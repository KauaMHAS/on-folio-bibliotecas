import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, defer, finalize, throwError, timeout } from 'rxjs';
import { API_URL } from '../config/api.config';
import { SessaoService } from '../services/sessao.service';
import { RequisicoesService } from '../services/requisicoes.service';
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessao = inject(SessaoService);
  const estado = inject(RequisicoesService);
  let url: URL;
  try {
    url = new URL(req.url);
  } catch {
    return next(req);
  }
  if (url.origin !== new URL(API_URL).origin) return next(req);
  const biblioteca = url.pathname.startsWith('/api/biblioteca/');
  const admin = url.pathname.startsWith('/api/admin/');
  const publica = ['/api/biblioteca/login', '/api/biblioteca/cadastro', '/api/auth/login'].includes(
    url.pathname,
  );
  const token = publica ? null : biblioteca ? sessao.token() : sessao.adminToken();
  const requisicao = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return defer(() => {
    const parar = estado.iniciar();
    return next(requisicao).pipe(
      timeout(60000),
      catchError((e: unknown) => {
        if (
          e instanceof HttpErrorResponse &&
          e.status === 401 &&
          !publica &&
          (biblioteca || admin || token)
        ) {
          sessao.sair(biblioteca ? 'biblioteca' : 'admin');
        }
        return throwError(() => e);
      }),
      finalize(parar),
    );
  });
};
