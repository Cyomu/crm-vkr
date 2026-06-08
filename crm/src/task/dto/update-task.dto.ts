export class UpdateTaskDto {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  dueDate?: string;
  estimatedTime?: number;
  actualTime?: number;
  assignedTo?: string;
}
