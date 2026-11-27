import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SuportePage } from '../pages/admin/suporte/suporte.page';
import { ChamadoPage } from '../pages/admin/chamado/chamado.page';
import { API_URL } from '../core/config/api.config';
import { corStatus, rotuloStatus } from '../shared/utils/suporte';

const chamado = (id: number, extra = {}) => ({
  idChamado: id,
  categoria: 'Conta',
  assunto: `Assunto ${id}`,
  status: 'Aberto',
  dataCriacao: '2026-11-20T10:00:00Z',
  dataAtualizacao: '2026-11-20T10:00:00Z',
  ultimaMensagem: 'Não consigo entrar',
  ultimaDoSuporte: false,
  totalMensagens: 1,
  leitorId: 7,
  leitorNome: 'Kaua',
  leitorEmail: 'kaua@ex.com',
  ...extra,
});

describe('Suporte no admin', () => {
  let backend: HttpTestingController;
  afterEach(() => vi.useRealTimers());

  it('lista os aguardando e filtra por status, categoria e busca', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(SuportePage);
    vi.advanceTimersByTime(250);

    const primeiro = backend.expectOne((r) => r.url === API_URL + '/api/admin/suporte');
    expect(primeiro.request.params.get('status')).toBe('Aberto');
    primeiro.flush([chamado(1), chamado(2, { categoria: 'Denúncia' })]);
    f.detectChanges();

    const texto = f.nativeElement.textContent as string;
    expect(texto).toContain('#1');
    expect(texto).toContain('Kaua');
    expect(texto).toContain('Aguardando suporte');

    f.componentInstance.trocarStatus('');
    f.componentInstance.aoFiltrarCategoria('Denúncia');
    f.componentInstance.aoBuscar('kaua');
    vi.advanceTimersByTime(250);
    const req = backend.expectOne((r) => r.url === API_URL + '/api/admin/suporte');
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.get('categoria')).toBe('Denúncia');
    expect(req.request.params.get('busca')).toBe('kaua');
    req.flush([]);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Nenhum chamado encontrado');
  });

  it('responde, resolve e mostra a conversa', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(ChamadoPage);
    const c = f.componentInstance;

    const detalhe = {
      ...chamado(5),
      printUrl: null,
      infoDispositivo: 'Samsung A14 · Android 14 · app 1.0',
      leitorEstado: 'SP',
      leitorFotoUrl: null,
      mensagens: [{ idMensagem: 1, texto: 'Não consigo entrar', doSuporte: false, dataEnvio: '2026-11-20T10:00:00Z' }],
    };
    backend.expectOne(API_URL + '/api/admin/suporte/5').flush(detalhe);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Samsung A14');

    // Sem texto não envia
    c.enviar();
    backend.expectNone(API_URL + '/api/admin/suporte/5/responder');

    c.usarModelo('Pode tentar sair e entrar de novo?');
    c.enviar(true);
    const resp = backend.expectOne(API_URL + '/api/admin/suporte/5/responder');
    expect(resp.request.body).toEqual({ texto: 'Pode tentar sair e entrar de novo?' });
    resp.flush({
      ...detalhe,
      status: 'Respondido',
      mensagens: [
        ...detalhe.mensagens,
        { idMensagem: 2, texto: 'Pode tentar sair e entrar de novo?', doSuporte: true, dataEnvio: '2026-11-20T11:00:00Z' },
      ],
    });

    // "Responder e resolver": depois da resposta, marca como resolvido
    const st = backend.expectOne(API_URL + '/api/admin/suporte/5/status');
    expect(st.request.body).toEqual({ status: 'Resolvido' });
    st.flush({ ...detalhe, status: 'Resolvido' });
    backend.expectOne(API_URL + '/api/admin/suporte/resumo').flush({ abertos: 0, respondidos: 0, resolvidos: 1 });
    f.detectChanges();

    expect(c.c()?.status).toBe('Resolvido');
    expect(f.nativeElement.textContent).toContain('Reabrir chamado');
    expect(c.resposta.value).toBe('');
  });

  it('o botão "Enviar resposta" envia de verdade (sem recarregar a página)', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(ChamadoPage);
    const detalhe = {
      ...chamado(5),
      printUrl: null,
      infoDispositivo: null,
      leitorEstado: null,
      leitorFotoUrl: null,
      mensagens: [{ idMensagem: 1, texto: 'Oi', doSuporte: false, dataEnvio: '2026-11-20T10:00:00Z' }],
    };
    backend.expectOne(API_URL + '/api/admin/suporte/5').flush(detalhe);
    f.detectChanges();

    const area = f.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    area.value = 'Já estamos vendo!';
    area.dispatchEvent(new Event('input'));
    f.detectChanges();

    // Clica no botão "Enviar resposta", como a pessoa faz
    const enviarBotao = f.nativeElement.querySelector('[data-acao="enviar-resposta"]') as HTMLButtonElement;
    expect(enviarBotao.disabled).toBe(false);
    expect(enviarBotao.form).toBeNull(); // sem <form>: nada de recarregar a página
    enviarBotao.click();

    const req = backend.expectOne(API_URL + '/api/admin/suporte/5/responder');
    expect(req.request.body).toEqual({ texto: 'Já estamos vendo!' });
    req.flush({
      ...detalhe,
      status: 'Respondido',
      mensagens: [...detalhe.mensagens, { idMensagem: 2, texto: 'Já estamos vendo!', doSuporte: true, dataEnvio: '2026-11-20T11:00:00Z' }],
    });
    backend.expectOne(API_URL + '/api/admin/suporte/resumo').flush({ abertos: 0, respondidos: 1, resolvidos: 0 });
    f.detectChanges();

    expect(f.nativeElement.querySelectorAll('.msg').length).toBe(2);
    expect(f.nativeElement.textContent).toContain('Já estamos vendo!');
  });

  it('se a API recusar a resposta, o erro aparece do lado do botão', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(ChamadoPage);
    backend.expectOne(API_URL + '/api/admin/suporte/3').flush({
      ...chamado(3, { categoria: 'Denúncia', assunto: 'Denúncia: Kaua' }),
      printUrl: null, infoDispositivo: null, leitorEstado: null, leitorFotoUrl: null,
      mensagens: [{ idMensagem: 1, texto: 'Motivo: Golpe ou fraude', doSuporte: false, dataEnvio: '2026-11-27T21:55:00Z' }],
    });
    f.detectChanges();

    f.componentInstance.resposta.setValue('Vamos analisar.');
    f.detectChanges();
    (f.nativeElement.querySelector('[data-acao="enviar-resposta"]') as HTMLButtonElement).click();
    backend
      .expectOne(API_URL + '/api/admin/suporte/3/responder')
      .flush({ erro: 'Falhou no servidor' }, { status: 500, statusText: 'Erro' });
    f.detectChanges();

    const erro = f.nativeElement.querySelector('.responder .erro') as HTMLElement;
    expect(erro).not.toBeNull();
    expect(f.componentInstance.resposta.value).toBe('Vamos analisar.'); // o texto não se perde
  });

  it('etiquetas de status', () => {
    expect(rotuloStatus('Aberto')).toBe('Aguardando suporte');
    expect(corStatus('Respondido')).toBe('roxo');
    expect(corStatus('Resolvido')).toBe('verde');
  });
});
