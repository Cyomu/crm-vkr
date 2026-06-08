import { crm } from '../api/crm';
import type { Ctx } from './types';

export async function attachProject(
  root: HTMLElement,
  ctx: Ctx,
  companyId: string,
  projectId: string,
): Promise<void> {
  root.innerHTML = `<p>Загрузка…</p>`;
  try {
    const [proj, members, roles, companyMembers] = await Promise.all([
      crm.project.get(companyId, projectId),
      crm.project.members(companyId, projectId),
      crm.role.list(),
      crm.company.membersList(companyId, 1, 200),
    ]);

    const memberIds = new Set(members.map((m) => m.id));
    const candidates = companyMembers.data.filter((u) => !memberIds.has(u.id));

    root.innerHTML = `
      <div class="panel">
        <h2>${escapeHtml(proj.name)}</h2>
        <p><small>${escapeHtml(proj.description ?? '')}</small></p>
        <p><a href="#/c/${companyId}/p/${projectId}/board">Доска задач</a></p>
      </div>
      <div class="panel">
        <h2>Участники проекта</h2>
        <form id="addM" class="form-grid">
          <label>Пользователь (из компании, не в проекте)
            <select name="userId" required>
              <option value="">—</option>
              ${candidates
                .map(
                  (u) =>
                    `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)} (${escapeHtml(u.email)})</option>`,
                )
                .join('')}
            </select>
          </label>
          <label>Роль
            <select name="role" required>
              ${roles.data
                .map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`)
                .join('')}
            </select>
          </label>
          <div class="actions"><button type="submit">Добавить</button></div>
        </form>
        <ul class="plain" id="ml">
          ${members
            .map(
              (m) =>
                `<li data-uid="${escapeHtml(m.id)}">${escapeHtml(m.name)} · ${escapeHtml(m.email)} · ${escapeHtml(m.roleType ?? '—')}
                  <button type="button" class="secondary rm" data-uid="${escapeHtml(m.id)}">Удалить</button></li>`,
            )
            .join('')}
        </ul>
      </div>
    `;

    root.querySelector('#addM')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const userId = String(fd.get('userId') ?? '');
      const role = String(fd.get('role') ?? '') as 'manager' | 'developer' | 'qa';
      try {
        await crm.project.addMember(companyId, projectId, { userId, role });
        ctx.flash('Участник добавлен', 'ok');
        void attachProject(root, ctx, companyId, projectId);
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });

    root.querySelectorAll('button.rm').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = (btn as HTMLButtonElement).dataset.uid;
        if (!uid || !confirm('Удалить участника?')) return;
        try {
          await crm.project.removeMember(companyId, projectId, uid);
          ctx.flash('Участник удалён', 'ok');
          void attachProject(root, ctx, companyId, projectId);
        } catch (err) {
          ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
        }
      });
    });
  } catch (err) {
    root.innerHTML = `<p class="flash err">${escapeHtml(err instanceof Error ? err.message : 'Ошибка')}</p>`;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
