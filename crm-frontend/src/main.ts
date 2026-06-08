import './style.css';
import { setToken, getToken } from './api/client';
import { guardRoute, parseHash, routeHref } from './router';
import type { Ctx } from './screens/types';
import { attachLogin } from './screens/login';
import { attachRegister } from './screens/register';
import { attachCompanies } from './screens/companies';
import { attachProfile } from './screens/profile';
import { attachCompany } from './screens/company';
import { attachProject } from './screens/project';
import { attachBoard } from './screens/board';

const app = document.querySelector<HTMLDivElement>('#app')!;

function flash(msg: string, type: 'ok' | 'err' = 'err'): void {
  const el = document.querySelector<HTMLDivElement>('#flash');
  if (!el) return;
  el.textContent = msg;
  el.className = `flash ${type}`;
  el.style.display = msg ? 'block' : 'none';
}

const ctx: Ctx = {
  flash,
  navigate: (path: string) => {
    location.hash = path.startsWith('#')
      ? path
      : `#/${path.replace(/^\//, '')}`;
  },
};

function headerNav(): string {
  const authed = !!getToken();
  if (!authed) {
    return `
      <header class="app-header">
        <strong>CRM</strong>
        <a href="#/login">Вход</a>
        <a href="#/register">Регистрация</a>
      </header>`;
  }
  return `
    <header class="app-header">
      <strong>CRM</strong>
      <a href="${routeHref({ name: 'companies' })}">Компании</a>
      <a href="${routeHref({ name: 'profile' })}">Профиль</a>
      <button type="button" class="secondary" id="logout">Выйти</button>
    </header>`;
}

async function render(): Promise<void> {
  const raw = parseHash();
  const route = guardRoute(raw);
  const target = routeHref(route);
  if (location.hash !== target) {
    location.hash = target;
    return;
  }

  app.innerHTML = `
    ${headerNav()}
    <div id="flash" class="flash" style="display:none" role="status"></div>
    <main id="outlet"></main>
  `;

  app.querySelector('#logout')?.addEventListener('click', () => {
    setToken(null);
    flash('Вы вышли', 'ok');
    ctx.navigate('login');
  });

  const outlet = app.querySelector<HTMLDivElement>('#outlet')!;
  outlet.innerHTML = '';

  switch (route.name) {
    case 'login':
      attachLogin(outlet, ctx);
      break;
    case 'register':
      attachRegister(outlet, ctx);
      break;
    case 'companies':
      await attachCompanies(outlet, ctx);
      break;
    case 'profile':
      await attachProfile(outlet, ctx);
      break;
    case 'company':
      await attachCompany(outlet, ctx, route.companyId);
      break;
    case 'project':
      await attachProject(outlet, ctx, route.companyId, route.projectId);
      break;
    case 'board':
      await attachBoard(outlet, ctx, route.companyId, route.projectId);
      break;
  }
}

window.addEventListener('hashchange', () => {
  void render();
});

if (!location.hash) {
  location.hash = getToken() ? '#/companies' : '#/login';
} else {
  void render();
}
