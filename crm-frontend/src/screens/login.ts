import { setToken } from '../api/client';
import { crm } from '../api/crm';
import type { Ctx } from './types';

export function attachLogin(root: HTMLElement, ctx: Ctx): void {
  root.innerHTML = `
    <div class="panel">
      <h2>Вход</h2>
      <form id="f">
        <div class="form-grid">
          <label>Email <input name="email" type="email" required autocomplete="username" /></label>
          <label>Пароль <input name="password" type="password" required autocomplete="current-password" /></label>
        </div>
        <div class="actions">
          <button type="submit">Войти</button>
          <a href="#/register">Регистрация</a>
        </div>
      </form>
    </div>
  `;
  root.querySelector('#f')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const email = String(fd.get('email') ?? '');
    const password = String(fd.get('password') ?? '');
    try {
      const { access_token } = await crm.auth.login({ email, password });
      setToken(access_token);
      ctx.flash('Вход выполнен', 'ok');
      ctx.navigate('companies');
    } catch (err) {
      ctx.flash(err instanceof Error ? err.message : 'Ошибка входа', 'err');
    }
  });
}
