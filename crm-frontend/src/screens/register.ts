import { setToken } from '../api/client';
import { crm } from '../api/crm';
import type { Ctx } from './types';

export function attachRegister(root: HTMLElement, ctx: Ctx): void {
  root.innerHTML = `
    <div class="panel">
      <h2>Регистрация</h2>
      <form id="f">
        <div class="form-grid">
          <label>Имя <input name="name" required autocomplete="name" /></label>
          <label>Email <input name="email" type="email" required autocomplete="email" /></label>
          <label>Пароль <input name="password" type="password" required minlength="4" autocomplete="new-password" /></label>
        </div>
        <div class="actions">
          <button type="submit">Создать аккаунт</button>
          <a href="#/login">Уже есть аккаунт</a>
        </div>
      </form>
    </div>
  `;
  root.querySelector('#f')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const name = String(fd.get('name') ?? '');
    const email = String(fd.get('email') ?? '');
    const password = String(fd.get('password') ?? '');
    try {
      const { access_token } = await crm.auth.register({ name, email, password });
      setToken(access_token);
      ctx.flash('Аккаунт создан', 'ok');
      ctx.navigate('companies');
    } catch (err) {
      ctx.flash(err instanceof Error ? err.message : 'Ошибка регистрации', 'err');
    }
  });
}
