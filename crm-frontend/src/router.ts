import { getToken } from './api/client';

export type Route =
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'companies' }
  | { name: 'profile' }
  | { name: 'company'; companyId: string }
  | { name: 'project'; companyId: string; projectId: string }
  | { name: 'board'; companyId: string; projectId: string };

const AUTH_REQUIRED: Set<Route['name']> = new Set([
  'companies',
  'profile',
  'company',
  'project',
  'board',
]);

export function parseHash(): Route {
  const raw = location.hash.replace(/^#\/?/, '').trim() || 'login';
  const seg = raw.split('/').filter(Boolean);

  if (seg[0] === 'login' || seg.length === 0) return { name: 'login' };
  if (seg[0] === 'register') return { name: 'register' };
  if (seg[0] === 'companies') return { name: 'companies' };
  if (seg[0] === 'profile') return { name: 'profile' };

  if (seg[0] === 'c' && seg[1]) {
    const companyId = seg[1];
    if (seg[2] === 'p' && seg[3]) {
      const projectId = seg[3];
      if (seg[4] === 'board') return { name: 'board', companyId, projectId };
      return { name: 'project', companyId, projectId };
    }
    return { name: 'company', companyId };
  }

  return { name: 'login' };
}

export function routeHref(r: Route): string {
  switch (r.name) {
    case 'login':
      return '#/login';
    case 'register':
      return '#/register';
    case 'companies':
      return '#/companies';
    case 'profile':
      return '#/profile';
    case 'company':
      return `#/c/${r.companyId}`;
    case 'project':
      return `#/c/${r.companyId}/p/${r.projectId}`;
    case 'board':
      return `#/c/${r.companyId}/p/${r.projectId}/board`;
  }
}

export function guardRoute(route: Route): Route {
  if (AUTH_REQUIRED.has(route.name) && !getToken()) {
    return { name: 'login' };
  }
  if ((route.name === 'login' || route.name === 'register') && getToken()) {
    return { name: 'companies' };
  }
  return route;
}
