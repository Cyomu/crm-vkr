import { userRoleType } from '../common/enum';

const DEVELOPER_ALLOWED: Set<string> = new Set(['to_do', 'in_progress', 'qa_waiting']);
const QA_ALLOWED: Set<string> = new Set(['to_do', 'wait_for_fix', 'in_progress', 'complete']);

export function canSetTaskStatus(
  projectRole: string | null,
  fromStatus: string,
  toStatus: string,
): boolean {
  if (projectRole === userRoleType.ADMIN || projectRole === userRoleType.MANAGER) {
    return true;
  }
  if (projectRole === userRoleType.DEVELOPER) {
    if (fromStatus === 'qa_waiting') return false;
    return DEVELOPER_ALLOWED.has(toStatus);
  }
  if (projectRole === userRoleType.QA) {
    if (toStatus === 'wait_for_fix' || toStatus === 'complete')
      return fromStatus === 'qa_waiting';
    return QA_ALLOWED.has(toStatus);
  }
  return false;
}

export const ROLES_CAN_CREATE_TASK: Set<string> = new Set([
  userRoleType.ADMIN,
  userRoleType.MANAGER,
  userRoleType.QA,
]);
