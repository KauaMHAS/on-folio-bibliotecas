import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { SessaoService } from '../services/sessao.service';
import { API_URL } from '../config/api.config';

describe('Isolamento dos tokens', () => {
  let http: HttpClient, backend: HttpTestingController, sessao: SessaoService;
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    sessao = TestBed.inject(SessaoService);
    sessao.guardar('biblioteca-teste');
    sessao.guardar('admin-teste', 'admin');
  });
  afterEach(() => backend.verify());
  it('envia somente o token da área e não envia tokens a outras origens ou ao login', () => {
    for (const [path, token] of [
      [API_URL + '/api/biblioteca/meu-cadastro', 'Bearer biblioteca-teste'],
      [API_URL + '/api/admin/bibliotecas', 'Bearer admin-teste'],
      [API_URL + '.outro.exemplo/api/admin/bibliotecas', null],
      ['https://outra.exemplo/imagem', null],
      [API_URL + '/api/auth/login', null],
      [API_URL + '/api/biblioteca/login', null],
      [API_URL + '/api/biblioteca/cadastro', null],
    ]) {
      http.get(path!).subscribe();
      const req = backend.expectOne(path!);
      expect(req.request.headers.get('Authorization')).toBe(token);
      req.flush({});
    }
  });
  it('mantém o Content-Type do FormData sob controle do navegador', () => {
    http.post(API_URL + '/api/biblioteca/cadastro', new FormData()).subscribe();
    const req = backend.expectOne(API_URL + '/api/biblioteca/cadastro');
    expect(req.request.headers.has('Content-Type')).toBe(false);
    req.flush({});
  });
  it('um 401 protegido encerra apenas a sessão correspondente', () => {
    const sair = vi.spyOn(sessao, 'sair').mockImplementation(() => {});
    http.get(API_URL + '/api/admin/bibliotecas').subscribe({ error: () => {} });
    backend
      .expectOne(API_URL + '/api/admin/bibliotecas')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sair).toHaveBeenCalledWith('admin');
  });
  it('um 401 de login não encerra as sessões existentes', () => {
    const sair = vi.spyOn(sessao, 'sair').mockImplementation(() => {});
    http.post(API_URL + '/api/auth/login', {}).subscribe({ error: () => {} });
    backend
      .expectOne(API_URL + '/api/auth/login')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(sair).not.toHaveBeenCalled();
  });
});
