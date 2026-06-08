import type { Task } from '../types';
import { crm } from '../api/crm';

const STATUS_LABELS: Record<string, string> = {
  to_do: 'К выполнению',
  wait_for_fix: 'Ждёт правок',
  in_progress: 'В работе',
  qa_waiting: 'На QA',
  complete: 'Готово',
};

export type BoardColumn = { status: string; label: string; tasks: Task[] };

/** Параллельная загрузка статусов и списка задач, затем колонки Kanban по статусу */
export async function loadBoardData(
  companyId: string,
  projectId: string,
): Promise<{ columns: BoardColumn[] }> {
  const [statusRes, listRes] = await Promise.all([
    crm.task.statuses(companyId, projectId),
    crm.task.list(companyId, projectId),
  ]);

  const order = [...statusRes.data];
  const flat: Task[] = [];
  for (const g of listRes.data) {
    flat.push(...g.tasks);
  }

  const statusIndex = new Map(order.map((s, i) => [s, i]));
  const columns: BoardColumn[] = order.map((status) => ({
    status,
    label: STATUS_LABELS[status] ?? status,
    tasks: [],
  }));

  const orphan: Task[] = [];
  for (const t of flat) {
    const idx = statusIndex.get(t.status);
    if (idx !== undefined) {
      columns[idx]!.tasks.push(t);
    } else {
      orphan.push(t);
    }
  }
  if (orphan.length) {
    columns.push({
      status: '_other',
      label: 'Другое',
      tasks: orphan,
    });
  }

  return { columns };
}

export { STATUS_LABELS };
