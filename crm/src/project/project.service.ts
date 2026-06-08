import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { RoleService } from '../role/role.service';
import { SettingService } from '../common/setting/setting.service';
import {
  PaginationMeta,
  PaginationQueryDto,
  toPrismaPagination,
} from '../common/pagination/paginate-dto';
import { userRoleType } from '../common/enum';

const ROLE_MAP: Record<string, string> = {
  manager: userRoleType.MANAGER,
  developer: userRoleType.DEVELOPER,
  qa: userRoleType.QA,
};

@Injectable()
export class ProjectService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roleService: RoleService,
    private readonly settingService: SettingService,
  ) {}

  async createProject(
    userId: string,
    companyId: string,
    createProjectDto: CreateProjectDto,
  ) {
    await this.settingService.getPermission(companyId, userId);
    const project = await this.prisma.project.create({
      data: {
        ...createProjectDto,
        createdBy: userId,
        companyId: companyId,
      },
    });

    await this.prisma.projectMember.create({
      data: {
        userId: userId,
        projectId: project.id,
        companyId: companyId,
      },
    });
    await this.roleService.createRoleByCreateProject(
      companyId,
      project.id,
      userId,
    );
    return project;
  }

  async getProjectById(companyId: string, projectId: string, userId: string) {
    await this.settingService.getPermission(companyId, userId);
    return this.prisma.project.findUnique({
      where: {
        id: projectId,
      },
    });
  }

  private async canManageProject(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const isCompanyAdmin = await this.prisma.userRole.findFirst({
      where: {
        userId,
        companyId,
        projectId: null,
        roleType: userRoleType.ADMIN,
      },
    });
    if (isCompanyAdmin) return true;

    const isManager = await this.prisma.userRole.findFirst({
      where: {
        userId,
        companyId,
        projectId,
        roleType: userRoleType.MANAGER,
      },
    });
    return !!isManager;
  }

  private async ensureProjectMember(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<void> {
    const member = await this.prisma.projectMember.findFirst({
      where: { projectId, userId },
    });
    if (!member) {
      throw new ForbiddenException('Вы не участник этого проекта');
    }
  }

  async addMemberToProject(
    companyId: string,
    projectId: string,
    actorUserId: string,
    dto: AddProjectMemberDto,
  ) {
    await this.settingService.getPermission(companyId, actorUserId);

    const canManage = await this.canManageProject(
      companyId,
      projectId,
      actorUserId,
    );
    if (!canManage) {
      throw new ForbiddenException(
        'Добавлять участников могут только админ компании или менеджер проекта',
      );
    }

    const roleType = ROLE_MAP[dto.role];
    if (!roleType) {
      throw new BadRequestException(
        'Роль должна быть: manager, developer или qa',
      );
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, companyId },
    });
    if (!project) {
      throw new NotFoundException('Проект не найден');
    }

    const userInCompany = await this.prisma.companyMember.findFirst({
      where: { companyId, userId: dto.userId },
    });
    if (!userInCompany) {
      throw new BadRequestException(
        'Пользователь не состоит в этой организации',
      );
    }

    const alreadyInProject = await this.prisma.projectMember.findFirst({
      where: { projectId, userId: dto.userId },
    });
    if (alreadyInProject) {
      throw new BadRequestException('Пользователь уже в проекте');
    }

    await this.prisma.projectMember.create({
      data: {
        userId: dto.userId,
        projectId,
        companyId,
      },
    });

    await this.roleService.createRoleForProjectMember(
      companyId,
      projectId,
      dto.userId,
      roleType,
    );

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) return { roleType };
    return { ...user, roleType };
  }

  async getProjectMembers(
    companyId: string,
    projectId: string,
    userId: string,
  ): Promise<Array<Record<string, unknown>>> {
    await this.settingService.getPermission(companyId, userId);
    await this.ensureProjectMember(companyId, projectId, userId);

    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      orderBy: { addedAt: 'asc' },
    });

    const roles = await this.prisma.userRole.findMany({
      where: {
        projectId,
        companyId,
        userId: { in: members.map((m) => m.userId) },
      },
    });

    const roleByUserId = new Map(roles.map((r) => [r.userId, r.roleType]));

    return members.map((m) => {
      const { user } = m;
      const roleType = roleByUserId.get(m.userId) ?? null;
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        roleType,
        addedAt: m.addedAt,
      };
    });
  }

  async removeMemberFromProject(
    companyId: string,
    projectId: string,
    actorUserId: string,
    targetUserId: string,
  ) {
    await this.settingService.getPermission(companyId, actorUserId);

    const canManage = await this.canManageProject(
      companyId,
      projectId,
      actorUserId,
    );
    if (!canManage) {
      throw new ForbiddenException(
        'Удалять участников могут только админ компании или менеджер проекта',
      );
    }

    const targetMember = await this.prisma.projectMember.findFirst({
      where: { projectId, userId: targetUserId },
    });
    if (!targetMember) {
      throw new NotFoundException('Участник не найден в проекте');
    }

    await this.prisma.projectMember.delete({
      where: {
        projectId_userId: {
          projectId,
          userId: targetUserId,
        },
      },
    });

    await this.roleService.deleteRoleForProjectMember(
      companyId,
      projectId,
      targetUserId,
    );
  }

  async getProjectListByCompanyId(
    companyId: string,
    userId: string,
    pagination: PaginationQueryDto,
  ): Promise<{ data: unknown[]; meta: PaginationMeta }> {
    await this.settingService.getPermission(companyId, userId);

    const isCompanyAdmin = await this.prisma.userRole.findFirst({
      where: {
        userId,
        companyId,
        projectId: null,
        roleType: userRoleType.ADMIN,
      },
    });

    const where = isCompanyAdmin
      ? { companyId }
      : { companyId, members: { some: { userId } } };

    const { skip, take, page, limit } = toPrismaPagination(pagination);

    const [data, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.project.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    const meta: PaginationMeta = {
      total,
      page,
      limit,
      totalPages,
    };

    return { data, meta };
  }
}
