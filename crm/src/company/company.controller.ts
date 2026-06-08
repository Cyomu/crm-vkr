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
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../auth/guard/auth.guard';
import { IAM } from '../auth/decorators/iam.decorator';
import { CreateCompanyDto } from './dto/create-company.dto';
import { ConnectToCompanyDto } from './dto/connect-to-company.dto';
import { PaginationQueryDto } from '../common/pagination/paginate-dto';

@UseGuards(JwtAuthGuard)
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  async createCompany(
    @IAM() userId: string,
    @Body() createCompanyDto: CreateCompanyDto,
  ) {
    return await this.companyService.createCompany(userId, createCompanyDto);
  }

  @Get('list')
  async getMyCompanyList(
    @IAM() userId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return await this.companyService.getMyCompanyList(userId, pagination);
  }

  @Get(':id/members-list')
  async getCompanyMemberList(
    @Param('id') id: string,
    @IAM() userId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return await this.companyService.getCompanyMemberList(
      id,
      userId,
      pagination,
    );
  }

  @Post('connect')
  async connectToCompany(
    @IAM() userId: string,
    @Body() connectToCompanyDto: ConnectToCompanyDto,
  ) {
    return await this.companyService.connectToCompany(
      userId,
      connectToCompanyDto,
    );
  }

  @Delete(':id/disconnect')
  async disconnectFromCompany(@IAM() userId: string, @Param('id') id: string) {
    return await this.companyService.disconnectFromCompany(userId, id);
  }

  @Get(':id')
  async getCompanyById(@IAM() userId: string, @Param('id') id: string) {
    return await this.companyService.getCompanyById(userId, id);
  }
}
