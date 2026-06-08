export class PaginationQueryDto {
  page?: number = 1;
  limit?: number = 10;
}

export function toPrismaPagination(dto: PaginationQueryDto) {
  const page = Math.max(1, Number(dto.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(dto.limit) || 10));
  const skip = (page - 1) * limit;
  return { skip, take: limit, page, limit };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
