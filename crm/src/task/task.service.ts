import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SettingService } from '../common/setting/setting.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { userRoleType } from '../common/enum';
import { TASK_STATUS_ORDER, TASK_STATUS_SET, TASK_PRIORITIES } from '../common/enum';
import { canSetTaskStatus, ROLES_CAN_CREATE_TASK } from './task-status.helper';

@Injectable()
export class TaskService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingService: SettingService,
  ) {}

  private async getProjectRole(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<string | null> {
    const admin = await this.prisma.userRole.findFirst({
      where: {
        userId,
        companyId,
        projectId: null,
        roleType: userRoleType.ADMIN,
      },
    });
    if (admin) return userRoleType.ADMIN;

    const role = await this.prisma.userRole.findFirst({
      where: { userId, companyId, projectId },
    });
    return role?.roleType ?? null;
  }

  private async canManageProject(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const role = await this.getProjectRole(companyId, projectId, userId);
    return role === userRoleType.ADMIN || role === userRoleType.MANAGER;
  }

  private async ensureProjectMember(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<void> {
    await this.settingService.getPermission(companyId, userId);
    const member = await this.prisma.projectMember.findFirst({
      where: { projectId, userId },
    });
    if (!member) {
      throw new ForbiddenException('Вы не участник этого проекта');
    }
  }

  async create(
    companyId: string,
    projectId: string,
    userId: string,
    dto: CreateTaskDto,
  ) {
    await this.settingService.getPermission(companyId, userId);
    const role = await this.getProjectRole(companyId, projectId, userId);
    if (!role || !ROLES_CAN_CREATE_TASK.has(role)) {
      throw new ForbiddenException(
        'Создавать задачи могут только админ компании, менеджер или тестировщик проекта',
      );
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, companyId },
    });
    if (!project) throw new NotFoundException('Проект не найден');

    const status = dto.status && TASK_STATUS_SET.has(dto.status) ? dto.status : 'to_do';
    const priority = dto.priority && TASK_PRIORITIES.includes(dto.priority as any) ? dto.priority : 'medium';

    return this.prisma.task.create({
      data: {
        projectId,
        title: dto.title,
        description: dto.description,
        createdBy: userId,
        assignedTo: dto.assignedTo ?? undefined,
        status,
        priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        estimatedTime: dto.estimatedTime ?? undefined,
      },
    });
  }

  async getTaskStatusList(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<{ data: readonly string[] }> {
    await this.ensureProjectMember(companyId, projectId, userId);
    return { data: TASK_STATUS_ORDER };
  }

  private readonly ROLE_ORDER: Record<string, number> = {
    [userRoleType.ADMIN]: 0,
    [userRoleType.MANAGER]: 1,
    [userRoleType.DEVELOPER]: 2,
    [userRoleType.QA]: 3,
  };

  async getList(
    companyId: string,
    projectId: string,
    userId: string,
    filters?: { status?: string },
  ): Promise<{ data: Array<{ user: { id: string; name: string; email: string; roleType: string | null } | null; tasks: unknown[] }> }> {
    await this.ensureProjectMember(companyId, projectId, userId);

    const where: { projectId: string; status?: string } = { projectId };
    if (filters?.status && TASK_STATUS_SET.has(filters.status)) {
      where.status = filters.status;
    }

    const tasks = await this.prisma.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const assigneeIds = [...new Set(tasks.map((t) => t.assignedTo).filter(Boolean))] as string[];

    const roleByUserId = new Map<string, string>();
    if (assigneeIds.length > 0) {
      const roles = await this.prisma.userRole.findMany({
        where: { companyId, projectId, userId: { in: assigneeIds } },
      });
      roles.forEach((r) => roleByUserId.set(r.userId, r.roleType));
    }

    const sortedAssigneeIds = [...assigneeIds].sort((a, b) => {
      const orderA = this.ROLE_ORDER[roleByUserId.get(a) ?? ''] ?? 4;
      const orderB = this.ROLE_ORDER[roleByUserId.get(b) ?? ''] ?? 4;
      return orderA - orderB;
    });

    const users = await this.prisma.user.findMany({
      where: { id: { in: sortedAssigneeIds } },
      select: { id: true, name: true, email: true },
    });
    const userById = new Map(users.map((u) => [u.id, u]));

    const taskFields = (t: (typeof tasks)[0]) => ({
      id: t.id,
      projectId: t.projectId,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      createdBy: t.createdBy,
      assignedTo: t.assignedTo,
      dueDate: t.dueDate,
      estimatedTime: t.estimatedTime,
      actualTime: t.actualTime,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    });

    const data: Array<{ user: { id: string; name: string; email: string; roleType: string | null } | null; tasks: unknown[] }> = [];

    for (const uid of sortedAssigneeIds) {
      const u = userById.get(uid);
      if (!u) continue;
      const userTasks = tasks.filter((t) => t.assignedTo === uid).map(taskFields);
      data.push({
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          roleType: roleByUserId.get(uid) ?? null,
        },
        tasks: userTasks,
      });
    }

    const unassigned = tasks.filter((t) => !t.assignedTo).map(taskFields);
    if (unassigned.length > 0) {
      data.push({ user: null, tasks: unassigned });
    }

    return { data };
  }

  async getById(companyId: string, projectId: string, taskId: string, userId: string) {
    await this.ensureProjectMember(companyId, projectId, userId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
    });
    if (!task) throw new NotFoundException('Задача не найдена');
    return task;
  }

  async update(
    companyId: string,
    projectId: string,
    taskId: string,
    userId: string,
    dto: UpdateTaskDto,
  ) {
    await this.ensureProjectMember(companyId, projectId, userId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
    });
    if (!task) throw new NotFoundException('Задача не найдена');

    const role = await this.getProjectRole(companyId, projectId, userId);
    const canManage = await this.canManageProject(companyId, projectId, userId);
    const isAssignee = task.assignedTo === userId;

    const data: Record<string, unknown> = {};

    if (dto.status !== undefined) {
      if (!TASK_STATUS_SET.has(dto.status)) {
        throw new BadRequestException('Недопустимый статус');
      }
      if (!role || !canSetTaskStatus(role, task.status, dto.status)) {
        throw new ForbiddenException('Вам нельзя установить этот статус');
      }
      data.status = dto.status;
    }

    if (dto.priority !== undefined) {
      if (!canManage) {
        throw new ForbiddenException('Менять приоритет может только менеджер или админ');
      }
      if (!TASK_PRIORITIES.includes(dto.priority as any)) {
        throw new BadRequestException('Недопустимый приоритет');
      }
      data.priority = dto.priority;
    }

    if (dto.estimatedTime !== undefined || dto.actualTime !== undefined) {
      if (!isAssignee) {
        throw new ForbiddenException('Записывать время может только исполнитель задачи');
      }
      if (dto.estimatedTime !== undefined) data.estimatedTime = dto.estimatedTime;
      if (dto.actualTime !== undefined) data.actualTime = dto.actualTime;
    }

    const canEditFields = role && ROLES_CAN_CREATE_TASK.has(role);
    if (dto.title !== undefined) {
      if (!canEditFields) throw new ForbiddenException('Редактировать название могут только админ, менеджер или тестировщик');
      data.title = dto.title;
    }
    if (dto.description !== undefined) {
      if (!canEditFields) throw new ForbiddenException('Редактировать описание могут только админ, менеджер или тестировщик');
      data.description = dto.description;
    }
    if (dto.dueDate !== undefined) {
      if (!canEditFields) throw new ForbiddenException('Менять срок могут только админ, менеджер или тестировщик');
      data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }
    if (dto.assignedTo !== undefined) {
      if (!canManage) {
        throw new ForbiddenException('Назначать исполнителя может только менеджер или админ');
      }
      data.assignedTo = dto.assignedTo || null;
    }

    if (Object.keys(data).length === 0) return task;

    return this.prisma.task.update({
      where: { id: taskId },
      data,
    });
  }

  async delete(companyId: string, projectId: string, taskId: string, userId: string) {
    await this.settingService.getPermission(companyId, userId);

    const canManage = await this.canManageProject(companyId, projectId, userId);
    if (!canManage) {
      throw new ForbiddenException('Удалять задачу может только менеджер или админ компании');
    }

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
    });
    if (!task) throw new NotFoundException('Задача не найдена');

    await this.prisma.task.delete({
      where: { id: taskId },
    });
  }
}
