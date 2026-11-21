import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminPage } from '../pages/admin/admin.page';
import { API_URL } from '../core/config/api.config';

const base = {
  idConta: 7,
  nome: 'X',
  dataCriacao: '2026-10-12T14:00:00Z',
  email: 'a@a.com',
  tipo: 'Biblioteca',
  estado: 'SP',
  endereco: 'Rua A, 1',
  responsavel: 'Ana',
  telefone: null,
  descricao: null,
  horarioFuncionamento: null,
  fotoUrl: null,
  motivoRecusa: null,
};

function montar() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const backend = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(AdminPage);
  f.detectChanges();
  return { f, backend, el: f.nativeElement as HTMLElement };
}
const botoes = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('.acoes button')).map((b) => b.textContent!.trim());

describe('Bibliotecas no admin', () => {
  it('clicar em Confirmar recusa envia o POST', () => {
    const { f, backend, el } = montar();
    backend
      .expectOne((r) => r.url === API_URL + '/api/admin/bibliotecas')
      .flush([{ ...base, status: 'Pendente' }]);
    f.detectChanges();
    (
      Array.from(el.querySelectorAll('button')).find((b) =>
        b.textContent!.includes('Recusar'),
      ) as HTMLButtonElement
    ).click();
    f.detectChanges();
    f.componentInstance.motivo.setValue('Endereço inválido');
    f.detectChanges();
    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    f.detectChanges();
    backend.expectOne(API_URL + '/api/admin/bibliotecas/7/recusar');
  });

  it('recusada mostra só o botão Reconsiderar e devolve para pendentes', () => {
    const { f, backend, el } = montar();
    f.componentInstance.trocarStatus('Recusada');
    backend.match((r) => r.url === API_URL + '/api/admin/bibliotecas');
    f.componentInstance.ocupado.set(false);
    f.componentInstance.lista.set([{ ...base, status: 'Recusada', motivoRecusa: 'Foto ruim' }]);
    f.detectChanges();
    expect(botoes(el)).toEqual(['Reconsiderar']);
    expect(el.textContent).toContain('Foto ruim');

    (el.querySelector('.acoes button') as HTMLButtonElement).click();
    const req = backend.expectOne(API_URL + '/api/admin/bibliotecas/7/reconsiderar');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });
    backend.expectOne(API_URL + '/api/admin/resumo').flush({});
    backend.expectOne((r) => r.url === API_URL + '/api/admin/bibliotecas').flush([]);
    f.detectChanges();
    expect(el.textContent).toContain('voltou para os pendentes');
  });

  it('pendente mostra Aprovar e Recusar; busca filtra a lista', () => {
    const { f, backend, el } = montar();
    backend.expectOne((r) => r.url === API_URL + '/api/admin/bibliotecas').flush([
      { ...base, status: 'Pendente', nome: 'Biblioteca Mário de Andrade' },
      { ...base, idConta: 8, status: 'Pendente', nome: 'Escola Estadual', estado: 'RJ' },
    ]);
    f.detectChanges();
    expect(botoes(el)).toEqual(['Aprovar', 'Recusar', 'Aprovar', 'Recusar']);
    f.componentInstance.busca.set('mario');
    f.detectChanges();
    expect(el.querySelectorAll('.cadastro-admin').length).toBe(1);
    f.componentInstance.busca.set('rio de janeiro');
    f.detectChanges();
    expect(el.textContent).toContain('Escola Estadual');
  });
  it('aprovada mostra os matches feitos na biblioteca', () => {
    const { f, backend, el } = montar();
    backend.match((r) => r.url === API_URL + '/api/admin/bibliotecas');
    f.componentInstance.ocupado.set(false);
    f.componentInstance.lista.set([{ ...base, status: 'Aprovada' }]);
    f.detectChanges();
    expect(botoes(el)).toEqual(['Ver matches', 'Recusar']);
    (el.querySelector('.acoes button') as HTMLButtonElement).click();
    backend.expectOne(API_URL + '/api/admin/bibliotecas/7/matches').flush({
      total: 1,
      proximos: 1,
      realizados: 0,
      concluidos: 0,
      encontros: [
        {
          idEncontro: 1, idMatch: 3, dataHora: '2026-11-25T18:00:00Z', status: 'Aceito', concluido: false,
          leitorAId: 1, leitorA: 'Aura', leitorBId: 2, leitorB: 'Bruno', livroA: 'Duna', livroB: 'Torto Arado',
        },
      ],
    });
    f.detectChanges();
    const texto = el.textContent!;
    expect(texto).toContain('Aura');
    expect(texto).toContain('Torto Arado');
    expect(texto).toContain('Ocultar matches');
  });
});
