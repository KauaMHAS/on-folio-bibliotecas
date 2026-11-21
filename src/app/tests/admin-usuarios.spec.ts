import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { UsuariosPage } from '../pages/admin/usuarios/usuarios.page';
import { UsuarioDetalhePage } from '../pages/admin/usuario-detalhe/usuario-detalhe.page';
import { API_URL } from '../core/config/api.config';
import { tempoDesde, iniciais } from '../shared/utils/tempo';

const usuario = (id: number, nome: string, extra = {}) => ({
  idLeitor: id,
  nome,
  email: `${id}@ex.com`,
  estado: 'SP',
  fotoUrl: null,
  ehAdmin: false,
  ultimoAcesso: null,
  totalLivros: 0,
  totalMatches: 0,
  ...extra,
});

describe('Usuários no admin', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('lista, busca na API e ordena', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(UsuariosPage);
    vi.advanceTimersByTime(300);
    backend.expectOne(API_URL + '/api/admin/leitores').flush([
      usuario(1, 'Bruna', { totalLivros: 2 }),
      usuario(2, 'Aura', { totalLivros: 9, ehAdmin: true }),
    ]);
    f.detectChanges();
    const linhas = () =>
      Array.from(f.nativeElement.querySelectorAll('tbody tr')).map((t) =>
        (t as HTMLElement).textContent!.replace(/\s+/g, ' ').trim(),
      );
    expect(linhas()[0]).toContain('Aura');
    expect(linhas()[0]).toContain('Admin');

    f.componentInstance.aoBuscar('bru');
    f.componentInstance.aoFiltrarEstado('SP');
    vi.advanceTimersByTime(300);
    const req = backend.expectOne((r) => r.url === API_URL + '/api/admin/leitores');
    expect(req.request.params.get('busca')).toBe('bru');
    expect(req.request.params.get('estado')).toBe('SP');
    req.flush([usuario(1, 'Bruna')]);
    f.detectChanges();
    expect(linhas().length).toBe(1);
  });

  it('detalhe mostra livros e as bibliotecas onde marcou encontros', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    const backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(UsuarioDetalhePage);
    backend.expectOne(API_URL + '/api/admin/leitores/5').flush({
      ...usuario(5, 'Caio Lima'),
      bio: 'Leio fantasia',
      matchesConcluidos: 1,
      totalMatches: 3,
      livros: [
        { idLivro: 1, titulo: 'Duna', autor: 'Frank Herbert', ofertado: true, fotoUrl: null, pontoTroca: null },
      ],
      encontros: [
        { idEncontro: 1, dataHora: '2026-11-20T15:00:00Z', status: 'Aceito', local: 'Biblioteca Central', livroA: 'Duna', livroB: 'Neuromancer' },
        { idEncontro: 2, dataHora: '2026-11-10T15:00:00Z', status: 'Aceito', local: 'Biblioteca Central', livroA: 'X', livroB: 'Y' },
        { idEncontro: 3, dataHora: '2026-11-01T15:00:00Z', status: 'Recusado', local: 'Sesc', livroA: 'X', livroB: 'Y' },
      ],
    });
    f.detectChanges();
    const texto = f.nativeElement.textContent as string;
    expect(texto).toContain('Caio Lima');
    expect(texto).toContain('Duna');
    expect(f.componentInstance.locais()).toEqual([{ nome: 'Biblioteca Central', vezes: 2 }]);
  });
});

describe('utilitários de tempo', () => {
  it('formata tempo relativo e iniciais', () => {
    const agora = Date.parse('2026-11-21T12:00:00Z');
    expect(tempoDesde(null, agora)).toBe('Nunca');
    expect(tempoDesde('2026-11-21T11:30:00Z', agora)).toBe('Há 30 min');
    expect(tempoDesde('2026-11-20T11:00:00Z', agora)).toBe('Ontem');
    expect(tempoDesde('2026-11-11T12:00:00Z', agora)).toBe('Há 10 dias');
    expect(iniciais('Aura Silva Souza')).toBe('AS');
    expect(iniciais('')).toBe('?');
  });
});
