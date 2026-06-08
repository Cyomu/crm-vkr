import { Module } from '@nestjs/common';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { RoleService } from '../role/role.service';

@Module({
  controllers: [ProjectController],
  providers: [ProjectService, RoleService],
})
export class ProjectModule {}
