import { crm } from '../api/crm';
import type { Ctx } from './types';

export async function attachCompanies(root: HTMLElement, ctx: Ctx): Promise<void> {
  root.innerHTML = `<p>Загрузка…</p>`;
  try {
    const list = await crm.company.list(1, 50);
    root.innerHTML = `
      <div class="panel">
        <h2>Мои компании</h2>
        <form id="newCo" class="row">
          <input name="name" placeholder="Название новой компании" required style="flex:1;min-width:160px" />
          <button type="submit">Создать</button>
        </form>
        <form id="connect" class="row">
          <input name="invite_code" placeholder="Код приглашения" required style="flex:1;min-width:120px" />
          <button type="submit" class="secondary">Подключиться</button>
        </form>
        <ul class="plain">
          ${list.data
            .map(
              (c) =>
                `<li><a href="#/c/${c.id}">${escapeHtml(c.name)}</a> <small>код: ${escapeHtml(c.inviteCode)}</small></li>`,
            )
            .join('')}
        </ul>
        ${list.data.length === 0 ? '<p><small>Компаний пока нет</small></p>' : ''}
      </div>
    `;
    root.querySelector('#newCo')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const name = String(fd.get('name') ?? '').trim();
      try {
        await crm.company.create({ name });
        ctx.flash('Компания создана', 'ok');
        void attachCompanies(root, ctx);
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });
    root.querySelector('#connect')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const invite_code = String(fd.get('invite_code') ?? '').trim();
      try {
        await crm.company.connect({ invite_code });
        ctx.flash('Вы присоединились к компании', 'ok');
        void attachCompanies(root, ctx);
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
