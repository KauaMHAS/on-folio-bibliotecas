import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessaoService } from '../services/sessao.service';
export const exigeLogin: CanActivateFn = () =>
  inject(SessaoService).logado() ? true : inject(Router).createUrlTree(['/login']);
export const exigeAdmin: CanActivateFn = () =>
  inject(SessaoService).admin()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { area: 'admin' } });
export const soVisitante: CanActivateFn = (route) => {
  const s = inject(SessaoService),
    r = inject(Router);
  if (route.queryParamMap.get('area') === 'admin')
    return s.admin() ? r.createUrlTree(['/admin']) : true;
  return s.logado()
    ? r.createUrlTree(['/meu-espaco'])
    : s.admin()
      ? r.createUrlTree(['/admin'])
      : true;
};
