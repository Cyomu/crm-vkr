export type AccessToken = { access_token: string };

export type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

export type Company = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  inviteCode: string;
};

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type Paginated<T> = { data: T[]; meta: PaginationMeta };

export type Project = {
  id: string;
  name: string;
  description: string | null;
  companyId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
};

export type ProjectMember = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  roleType: string | null;
  addedAt: string;
};

export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  createdBy: string;
  assignedTo: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  estimatedTime: number | null;
  actualTime: number | null;
  createdAt: string;
  updatedAt: string;
};

export type TaskListGroup = {
  user: {
    id: string;
    name: string;
    email: string;
    roleType: string | null;
  } | null;
  tasks: Task[];
};

export type TaskListResponse = { data: TaskListGroup[] };
