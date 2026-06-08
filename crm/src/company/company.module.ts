import { Module } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyController } from './company.controller';
import { RoleService } from '../role/role.service';

@Module({
  controllers: [CompanyController],
  providers: [CompanyService, RoleService],
})
export class CompanyModule {}
