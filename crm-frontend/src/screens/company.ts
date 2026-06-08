import { crm } from '../api/crm';
import type { Ctx } from './types';

export async function attachCompany(
  root: HTMLElement,
  ctx: Ctx,
  companyId: string,
): Promise<void> {
  root.innerHTML = `<p>Загрузка…</p>`;
  try {
    const [co, members, projects] = await Promise.all([
      crm.company.get(companyId),
      crm.company.membersList(companyId, 1, 100),
      crm.project.list(companyId, 1, 50),
    ]);
    root.innerHTML = `
      <div class="panel">
        <h2>${escapeHtml(co.name)}</h2>
        <p><small>invite: ${escapeHtml(co.inviteCode)} · id: ${escapeHtml(co.id)}</small></p>
        <div class="actions">
          <button type="button" id="leave" class="secondary">Покинуть компанию</button>
        </div>
      </div>
      <div class="panel">
        <h2>Проекты</h2>
        <form id="newP" class="row">
          <input name="name" placeholder="Название проекта" required style="flex:1" />
          <input name="description" placeholder="Описание (необязательно)" style="flex:1" />
          <button type="submit">Создать проект</button>
        </form>
        <ul class="plain">
          ${projects.data
            .map(
              (p) =>
                `<li><a href="#/c/${companyId}/p/${p.id}">${escapeHtml(p.name)}</a></li>`,
            )
            .join('')}
        </ul>
      </div>
      <div class="panel">
        <h2>Участники компании (${members.meta.total})</h2>
        <ul class="plain">
          ${members.data
            .map((u) => `<li>${escapeHtml(u.name)} · ${escapeHtml(u.email)}</li>`)
            .join('')}
        </ul>
      </div>
    `;
    root.querySelector('#leave')?.addEventListener('click', async () => {
      if (!confirm('Покинуть компанию?')) return;
      try {
        await crm.company.disconnect(companyId);
        ctx.flash('Вы вышли из компании', 'ok');
        ctx.navigate('companies');
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });
    root.querySelector('#newP')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const name = String(fd.get('name') ?? '').trim();
      const description = String(fd.get('description') ?? '').trim();
      try {
        await crm.project.create(companyId, {
          name,
          ...(description ? { description } : {}),
        });
        ctx.flash('Проект создан', 'ok');
        void attachCompany(root, ctx, companyId);
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });
  } catch (err) {
    root.innerHTML = `<p class="flash err">${escapeHtml(err instanceof Error ? err.message : 'Ошибка')}</p>`;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
