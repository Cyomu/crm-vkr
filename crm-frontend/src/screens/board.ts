import { crm } from '../api/crm';
import type { Task } from '../types';
import type { BoardColumn } from './boardData';
import { loadBoardData, STATUS_LABELS } from './boardData';
import type { Ctx } from './types';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function renderColumns(columns: BoardColumn[]): string {
  return `
    <div class="board-wrap">
      <div class="board">
        ${columns
          .map(
            (col) => `
          <div class="column" data-status="${escapeHtml(col.status)}">
            <h3>${escapeHtml(col.label)} <span style="opacity:.6">(${col.tasks.length})</span></h3>
            <div class="column-body" data-drop="${escapeHtml(col.status)}">
            ${col.tasks
              .map(
                (t: Task) => `
              <div class="card" draggable="true" data-task="${escapeHtml(t.id)}" data-status="${escapeHtml(t.status)}">
                <div>${escapeHtml(t.title)}</div>
                <div class="meta">${escapeHtml(t.priority)} · ${escapeHtml(STATUS_LABELS[t.status] ?? t.status)}</div>
              </div>`,
              )
              .join('')}
            </div>
          </div>`,
          )
          .join('')}
      </div>
    </div>
    <p><small>Перетащите карточку в другую колонку, чтобы сменить статус. Клик — редактирование.</small></p>
  `;
}

export async function attachBoard(
  root: HTMLElement,
  ctx: Ctx,
  companyId: string,
  projectId: string,
): Promise<void> {
  let columns: BoardColumn[] = [];
  let statusOptions: string[] = [];
  let draggedTaskId: string | null = null;
  /** После drop браузер может отправить click на карточку — один раз глушим. */
  let suppressCardClick = false;

  const findTask = (id: string): Task | undefined =>
    columns.flatMap((c) => c.tasks).find((t) => t.id === id);

  const moveTaskLocal = (taskId: string, toStatus: string): void => {
    let task: Task | undefined;
    for (const col of columns) {
      const idx = col.tasks.findIndex((t) => t.id === taskId);
      if (idx >= 0) {
        task = col.tasks.splice(idx, 1)[0];
        break;
      }
    }
    if (!task) return;
    task = { ...task, status: toStatus };
    const target = columns.find((c) => c.status === toStatus);
    if (target) target.tasks.push(task);
    else {
      const other = columns.find((c) => c.status === '_other');
      if (other) other.tasks.push(task);
    }
  };

  const bindBoardDnD = () => {
    root.querySelectorAll('.card').forEach((el) => {
      const card = el as HTMLElement;
      card.addEventListener('mousedown', () => {
        suppressCardClick = false;
      });
      card.addEventListener('dragstart', (e) => {
        draggedTaskId = card.dataset.task ?? null;
        card.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', draggedTaskId ?? '');
        }
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        draggedTaskId = null;
        root.querySelectorAll('.column.drag-over').forEach((c) => {
          c.classList.remove('drag-over');
        });
      });
      card.addEventListener('click', () => {
        if (suppressCardClick) {
          suppressCardClick = false;
          return;
        }
        void (async () => {
          const id = card.dataset.task;
          if (!id) return;
          let task = findTask(id);
          if (!task) return;
          try {
            task = await crm.task.get(companyId, projectId, id);
          } catch {
            /* данные с доски */
          }
          openModal(task);
        })();
      });
    });

    root.querySelectorAll('.column-body').forEach((zone) => {
      const body = zone as HTMLElement;
      const column = body.closest('.column') as HTMLElement | null;
      const dropStatus = body.dataset.drop ?? '';

      body.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        column?.classList.add('drag-over');
      });
      body.addEventListener('dragleave', (e) => {
        if (e.relatedTarget && body.contains(e.relatedTarget as Node)) return;
        column?.classList.remove('drag-over');
      });
      body.addEventListener('drop', (e) => {
        e.preventDefault();
        column?.classList.remove('drag-over');
        const taskId = draggedTaskId ?? e.dataTransfer?.getData('text/plain');
        if (!taskId || !dropStatus || dropStatus === '_other') return;

        const task = findTask(taskId);
        if (!task || task.status === dropStatus) return;

        suppressCardClick = true;
        const prevStatus = task.status;
        moveTaskLocal(taskId, dropStatus);
        paint();

        void crm.task
          .update(companyId, projectId, taskId, { status: dropStatus })
          .then(() => ctx.flash('Статус обновлён', 'ok'))
          .catch((err) => {
            moveTaskLocal(taskId, prevStatus);
            paint();
            ctx.flash(
              err instanceof Error ? err.message : 'Не удалось сменить статус',
              'err',
            );
          });
      });
    });
  };

  const paint = () => {
    root.querySelector('#boardArea')!.innerHTML = renderColumns(columns);
    bindBoardDnD();
  };

  const openModal = (task: Task | null) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const isNew = !task;
    const t = task ?? ({} as Partial<Task>);
    const opts =
      statusOptions.length > 0
        ? statusOptions
        : ['to_do', 'wait_for_fix', 'in_progress', 'qa_waiting', 'complete'];
    backdrop.innerHTML = `
      <div class="modal" role="dialog">
        <h3>${isNew ? 'Новая задача' : 'Задача'}</h3>
        <form id="tf">
          <div class="form-grid">
            <label>Заголовок <input name="title" required value="${escapeHtml(t.title ?? '')}" /></label>
            <label>Описание <textarea name="description" rows="3">${escapeHtml(t.description ?? '')}</textarea></label>
            <label>Статус
              <select name="status">
                ${opts
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s)}" ${t.status === s ? 'selected' : ''}>${escapeHtml(STATUS_LABELS[s] ?? s)}</option>`,
                  )
                  .join('')}
              </select>
            </label>
            <label>Приоритет
              <select name="priority">
                ${['low', 'medium', 'high']
                  .map(
                    (p) =>
                      `<option value="${p}" ${(t.priority ?? 'medium') === p ? 'selected' : ''}>${p}</option>`,
                  )
                  .join('')}
              </select>
            </label>
            <label>Срок (ISO) <input name="dueDate" value="${t.dueDate ? escapeHtml(String(t.dueDate).slice(0, 16)) : ''}" placeholder="2026-05-20T12:00" /></label>
            <label>Оценка мин. <input name="estimatedTime" type="number" value="${t.estimatedTime ?? ''}" /></label>
            ${!isNew ? `<label>Факт мин. <input name="actualTime" type="number" value="${t.actualTime ?? ''}" /></label>` : ''}
            <label>Исполнитель (uuid) <input name="assignedTo" value="${escapeHtml(t.assignedTo ?? '')}" placeholder="uuid или пусто" /></label>
          </div>
          <div class="actions">
            <button type="submit">${isNew ? 'Создать' : 'Сохранить'}</button>
            ${!isNew ? `<button type="button" class="secondary" id="del">Удалить</button>` : ''}
            <button type="button" class="secondary" id="cancel">Закрыть</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.querySelector('#cancel')?.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    backdrop.querySelector('#del')?.addEventListener('click', async () => {
      if (!task || !confirm('Удалить задачу?')) return;
      try {
        await crm.task.delete(companyId, projectId, task.id);
        ctx.flash('Задача удалена', 'ok');
        close();
        await reload();
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });

    backdrop.querySelector('#tf')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const title = String(fd.get('title') ?? '').trim();
      const description = String(fd.get('description') ?? '');
      const status = String(fd.get('status') ?? '');
      const priority = String(fd.get('priority') ?? '');
      const dueDateRaw = String(fd.get('dueDate') ?? '').trim();
      const estimatedRaw = String(fd.get('estimatedTime') ?? '').trim();
      const actualRaw = String(fd.get('actualTime') ?? '').trim();
      const assignedTo = String(fd.get('assignedTo') ?? '').trim();

      try {
        if (isNew) {
          await crm.task.create(companyId, projectId, {
            title,
            ...(description ? { description } : {}),
            ...(status ? { status } : {}),
            ...(priority ? { priority } : {}),
            ...(dueDateRaw ? { dueDate: new Date(dueDateRaw).toISOString() } : {}),
            ...(estimatedRaw ? { estimatedTime: Number(estimatedRaw) } : {}),
            ...(assignedTo ? { assignedTo } : {}),
          });
          ctx.flash('Задача создана', 'ok');
        } else {
          const cur = task as Task;
          const body: Record<string, unknown> = {};
          if (title !== cur.title) body.title = title;
          if (description !== (cur.description ?? ''))
            body.description = description || null;
          if (status !== cur.status) body.status = status;
          if (priority !== cur.priority) body.priority = priority;
          const dueIso = dueDateRaw
            ? new Date(dueDateRaw).toISOString()
            : '';
          const prevDue = cur.dueDate ? String(cur.dueDate) : '';
          if (dueIso !== prevDue) body.dueDate = dueDateRaw ? dueIso : null;
          if (estimatedRaw !== String(cur.estimatedTime ?? '')) {
            body.estimatedTime = estimatedRaw ? Number(estimatedRaw) : null;
          }
          if (actualRaw !== String(cur.actualTime ?? '')) {
            body.actualTime = actualRaw ? Number(actualRaw) : null;
          }
          if (assignedTo !== (cur.assignedTo ?? '')) {
            body.assignedTo = assignedTo || null;
          }
          if (Object.keys(body).length === 0) {
            ctx.flash('Нет изменений', 'err');
            return;
          }
          await crm.task.update(companyId, projectId, cur.id, body);
          ctx.flash('Сохранено', 'ok');
        }
        close();
        await reload();
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });
  };

  const reload = async () => {
    const statusEl = root.querySelector('#boardStatus') as HTMLElement;
    statusEl.className = 'hint';
    statusEl.textContent = 'Загрузка доски (статусы и задачи параллельно)…';
    try {
      const loaded = await loadBoardData(companyId, projectId);
      columns = loaded.columns;
      statusOptions = columns
        .map((c) => c.status)
        .filter((s) => s !== '_other');
      statusEl.textContent = '';
      statusEl.className = '';
      paint();
    } catch (err) {
      statusEl.className = 'flash err';
      statusEl.textContent =
        err instanceof Error ? err.message : 'Ошибка загрузки';
    }
  };

  root.innerHTML = `
    <div class="panel">
      <h2>Доска задач</h2>
      <div class="row">
        <a href="#/c/${escapeHtml(companyId)}/p/${escapeHtml(projectId)}">← Проект</a>
        <button type="button" id="refresh">Обновить</button>
        <button type="button" id="newTask">Новая задача</button>
      </div>
      <p id="boardStatus"></p>
    </div>
    <div id="boardArea"></div>
  `;

  root.querySelector('#refresh')?.addEventListener('click', () => void reload());
  root.querySelector('#newTask')?.addEventListener('click', () => openModal(null));

  await reload();
}
