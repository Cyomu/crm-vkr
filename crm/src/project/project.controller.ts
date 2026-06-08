import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProjectService } from './project.service';
import { IAM } from '../auth/decorators/iam.decorator';
import { CreateProjectDto } from './dto/create-project.dto';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { PaginationQueryDto } from '../common/pagination/paginate-dto';
import { JwtAuthGuard } from '../auth/guard/auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('project')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Post(':companyId')
  async createProject(
    @IAM() userId: string,
    @Param('companyId') companyId: string,
    @Body() createProjectDto: CreateProjectDto,
  ) {
    return this.projectService.createProject(
      userId,
      companyId,
      createProjectDto,
    );
  }

  @Get(':companyId/list')
  async getProjectList(
    @Param('companyId') companyId: string,
    @IAM() userId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return await this.projectService.getProjectListByCompanyId(
      companyId,
      userId,
      pagination,
    );
  }

  @Post(':companyId/:projectId/members')
  async addProjectMember(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
    @Body() dto: AddProjectMemberDto,
  ) {
    return await this.projectService.addMemberToProject(
      companyId,
      projectId,
      userId,
      dto,
    );
  }

  @Get(':companyId/:projectId/members')
  async getProjectMembers(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
  ) {
    return await this.projectService.getProjectMembers(
      companyId,
      projectId,
      userId,
    );
  }

  @Delete(':companyId/:projectId/members/:userId')
  async removeProjectMember(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @Param('userId') targetUserId: string,
    @IAM() userId: string,
  ) {
    await this.projectService.removeMemberFromProject(
      companyId,
      projectId,
      userId,
      targetUserId,
    );
  }

  @Get(':companyId/:projectId')
  async getProjectById(
    @Param('companyId') companyId: string,
    @Param('projectId') projectId: string,
    @IAM() userId: string,
  ) {
    return await this.projectService.getProjectById(
      companyId,
      projectId,
      userId,
    );
  }
}
