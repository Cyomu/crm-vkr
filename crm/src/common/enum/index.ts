export enum userRoleType {
  ADMIN = 'admin',
  MANAGER = 'manager',
  USER = 'user',
  QA = 'qa',
  DEVELOPER = 'developer',
}

export const TASK_STATUS_ORDER = [
  'to_do',
  'wait_for_fix',
  'in_progress',
  'qa_waiting',
  'complete',
] as const;

export type TaskStatus = (typeof TASK_STATUS_ORDER)[number];

export const TASK_STATUS_SET = new Set<string>(TASK_STATUS_ORDER);

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];
