import { crm } from '../api/crm';
import type { Ctx } from './types';

export async function attachProfile(root: HTMLElement, ctx: Ctx): Promise<void> {
  root.innerHTML = `<p>Загрузка…</p>`;
  try {
    const u = await crm.user.profile();
    root.innerHTML = `
      <div class="panel">
        <h2>Профиль</h2>
        <p><strong>${escapeHtml(u.name)}</strong> · ${escapeHtml(u.email)}</p>
        <p class="meta"><small>id: ${escapeHtml(u.id)}</small></p>
        <form id="f">
          <div class="form-grid">
            <label>Новое имя <input name="name" value="${escapeHtml(u.name)}" /></label>
            <label>Новый email <input name="email" type="email" value="${escapeHtml(u.email)}" /></label>
          </div>
          <div class="actions">
            <button type="submit">Сохранить</button>
          </div>
        </form>
      </div>
    `;
    root.querySelector('#f')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const name = String(fd.get('name') ?? '').trim();
      const email = String(fd.get('email') ?? '').trim();
      const body: { name?: string; email?: string } = {};
      if (name && name !== u.name) body.name = name;
      if (email && email !== u.email) body.email = email;
      if (!Object.keys(body).length) {
        ctx.flash('Нет изменений', 'err');
        return;
      }
      try {
        await crm.user.updateProfile(body);
        ctx.flash('Профиль обновлён', 'ok');
        void attachProfile(root, ctx);
      } catch (err) {
        ctx.flash(err instanceof Error ? err.message : 'Ошибка', 'err');
      }
    });
  } catch (err) {
    root.innerHTML = `<p class="flash err">${escapeHtml(err instanceof Error ? err.message : 'Ошибка')}</p>`;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}
