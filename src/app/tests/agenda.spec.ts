import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AgendaPage } from '../pages/agenda/agenda.page';
import { API_URL } from '../core/config/api.config';

const item = {
  idEncontro: 5,
  dataHora: '2026-10-20T17:30:00Z',
  leitorANome: 'Ana',
  livroATitulo: 'Dom Casmurro',
  leitorBNome: 'Bruno',
  livroBTitulo: 'O Cortiço',
  trocaConcluida: false,
};

describe('Agenda da biblioteca', () => {
  let backend: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  it('lista os próximos encontros e troca para os anteriores', () => {
    const f = TestBed.createComponent(AgendaPage);
    f.detectChanges();
    backend
      .expectOne((r) => r.url === `${API_URL}/api/biblioteca/agenda` && r.params.get('passados') === 'false')
      .flush([item]);
    f.detectChanges();
    const texto = (f.nativeElement as HTMLElement).textContent!;
    expect(texto).toContain('Ana');
    expect(texto).toContain('Dom Casmurro');
    expect(texto).toContain('O Cortiço');

    f.componentInstance.trocarAba('passados');
    backend
      .expectOne((r) => r.url === `${API_URL}/api/biblioteca/agenda` && r.params.get('passados') === 'true')
      .flush([]);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Ainda não há encontros anteriores');
  });

  it('mostra o erro quando a API falha', () => {
    const f = TestBed.createComponent(AgendaPage);
    f.detectChanges();
    backend.expectOne((r) => r.url === `${API_URL}/api/biblioteca/agenda`)
      .flush({ erro: 'Falhou' }, { status: 500, statusText: 'Erro' });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Falhou');
  });
});
