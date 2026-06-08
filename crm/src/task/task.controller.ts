import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TaskService } from './task.service';
import { IAM } from '../auth/decorators/iam.decorator';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { JwtAuthGuard } from '../auth/guard/auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('project')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post(':companyId/:projectId/tasks')
  async createTask(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.taskService.create(companyId, projectId, userId, dto);
  }

  @Get(':companyId/:projectId/task-statuses')
  async getTaskStatusList(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
  ) {
    return this.taskService.getTaskStatusList(companyId, projectId, userId);
  }

  @Get(':companyId/:projectId/tasks')
  async getTaskList(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
    @Query('status') status?: string,
  ) {
    return this.taskService.getList(companyId, projectId, userId, { status });
  }

  @Get(':companyId/:projectId/tasks/:taskId')
  async getTaskById(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @IAM() userId: string,
  ) {
    return this.taskService.getById(companyId, projectId, taskId, userId);
  }

  @Patch(':companyId/:projectId/tasks/:taskId')
  async updateTask(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @IAM() userId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.taskService.update(companyId, projectId, taskId, userId, dto);
  }

  @Delete(':companyId/:projectId/tasks/:taskId')
  async deleteTask(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @IAM() userId: string,
  ) {
    await this.taskService.delete(companyId, projectId, taskId, userId);
  }
}
