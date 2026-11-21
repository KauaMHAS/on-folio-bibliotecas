import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { routes } from '../app.routes';
import { Raiz } from '../raiz';
import { CadastroPage } from '../pages/cadastro/cadastro.page';
import { LoginPage } from '../pages/login/login.page';
import { MeuEspacoPage } from '../pages/meu-espaco/meu-espaco.page';
import { AdminPage } from '../pages/admin/admin.page';
import { SessaoService } from '../core/services/sessao.service';
import { authInterceptor } from '../core/interceptors/auth.interceptor';
import { API_URL } from '../core/config/api.config';
const dados = {
  email: 'local@exemplo.com',
  status: 'Pendente',
  motivoRecusa: null,
  nome: 'Biblioteca Central',
  estado: 'RJ',
  endereco: 'Rua Central, 100',
  tipo: 'Biblioteca',
  telefone: '111111111',
  responsavel: 'Ana Silva',
  descricao: 'Leitura',
  horarioFuncionamento: '9h às 18h',
  fotoUrl: null,
};
describe('Fluxos do Saori', () => {
  let backend: HttpTestingController;
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());
  it('renderiza o componente raiz e a página inicial', async () => {
    const f = TestBed.createComponent(Raiz);
    f.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Cadastrar minha biblioteca');
    expect(f.nativeElement.textContent).toContain('Seu espaço pode conectar');
  });
  it('protege ambas as áreas e permite abrir termos e privacidade', async () => {
    const h = await RouterTestingHarness.create();
    for (const url of ['/meu-espaco', '/admin']) {
      await h.navigateByUrl(url);
      expect(TestBed.inject(Router).url.startsWith('/login')).toBe(true);
    }
    for (const url of ['/termos', '/privacidade']) {
      await h.navigateByUrl(url);
      expect(TestBed.inject(Router).url).toBe(url);
    }
  });
  it('bloqueia cadastro inválido e exige aceite antes de enviar multipart', () => {
    const f = TestBed.createComponent(CadastroPage),
      c = f.componentInstance;
    f.detectChanges();
    c.enviar();
    expect(c.form.invalid).toBe(true);
    backend.expectNone(API_URL + '/api/biblioteca/cadastro');
    c.form.patchValue({
      nome: 'Biblioteca',
      estado: 'RJ',
      endereco: 'Rua Exemplo, 100',
      responsavel: 'Ana',
      email: 'ana@exemplo.com',
      senha: 'teste1234',
      confirmarSenha: 'teste1234',
    });
    c.enviar();
    backend.expectNone(API_URL + '/api/biblioteca/cadastro');
    c.form.controls.termos.setValue(true);
    c.enviar();
    const req = backend.expectOne(API_URL + '/api/biblioteca/cadastro');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('Estado')).toBe('RJ');
    req.flush({}, { status: 201, statusText: 'Created' });
    expect(c.concluido()).toBe(true);
    expect(c.form.controls.senha.value).toBe('');
  });
  it('não envia o cadastro sem escolher o estado', () => {
    const f = TestBed.createComponent(CadastroPage),
      c = f.componentInstance;
    f.detectChanges();
    c.form.patchValue({
      nome: 'Biblioteca',
      endereco: 'Rua Exemplo, 100',
      responsavel: 'Ana',
      email: 'ana@exemplo.com',
      senha: 'teste1234',
      confirmarSenha: 'teste1234',
      termos: true,
    });
    expect(c.form.controls.estado.invalid).toBe(true);
    c.enviar();
    backend.expectNone(API_URL + '/api/biblioteca/cadastro');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Escolha o estado onde fica o local');
  });
  it('apresenta mensagem específica para credenciais inválidas', () => {
    const f = TestBed.createComponent(LoginPage),
      c = f.componentInstance;
    c.form.setValue({ email: 'ana@exemplo.com', senha: 'errada' });
    c.entrar();
    backend
      .expectOne(API_URL + '/api/biblioteca/login')
      .flush({ erro: 'Falha' }, { status: 401, statusText: 'Unauthorized' });
    expect(c.erro()).toBe('E-mail ou senha inválidos.');
  });
  it('não guarda token administrativo de leitor sem permissão', () => {
    const f = TestBed.createComponent(LoginPage),
      c = f.componentInstance;
    c.admin.set(true);
    c.form.setValue({ email: 'ana@exemplo.com', senha: 'teste' });
    c.entrar();
    backend
      .expectOne(API_URL + '/api/auth/login')
      .flush({ token: 'nao-admin', leitor: { ehAdmin: false } });
    expect(TestBed.inject(SessaoService).admin()).toBe(false);
    expect(c.erro()).toContain('não tem permissão');
  });
  it('Atualizar reflete o status e o motivo recebido da API', () => {
    const f = TestBed.createComponent(MeuEspacoPage);
    f.detectChanges();
    backend.expectOne(API_URL + '/api/biblioteca/meu-cadastro').flush(dados);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Aguardando aprovação');
    f.componentInstance.carregar();
    backend
      .expectOne(API_URL + '/api/biblioteca/meu-cadastro')
      .flush({ ...dados, status: 'Recusada', motivoRecusa: 'Endereço incompleto' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Endereço incompleto');
  });
  it('exige motivo na recusa e recarrega a lista após a decisão', () => {
    const f = TestBed.createComponent(AdminPage),
      c = f.componentInstance;
    const item = { ...dados, status: 'Pendente' as const, idConta: 1, dataCriacao: '2026-10-11T10:00:00Z' };
    backend.expectOne((r) => r.url.endsWith('/api/admin/bibliotecas')).flush([item]);
    c.abrirRecusa(1);
    c.recusar(item);
    backend.expectNone(API_URL + '/api/admin/bibliotecas/1/recusar');
    c.motivo.setValue('Endereço incompleto');
    c.recusar(item);
    const req = backend.expectOne(API_URL + '/api/admin/bibliotecas/1/recusar');
    expect(req.request.body).toEqual({ motivo: 'Endereço incompleto' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    backend.expectOne(API_URL + '/api/admin/resumo').flush({});
    backend.expectOne((r) => r.url.endsWith('/api/admin/bibliotecas')).flush([]);
    expect(c.lista()).toEqual([]);
  });
});
