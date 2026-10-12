import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AdminPage } from '../pages/admin/admin.page';
import { API_URL } from '../core/config/api.config';

describe('Recusar no admin', () => {
  it('clicar em Confirmar recusa envia o POST', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const backend = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(AdminPage);
    f.detectChanges();
    backend.expectOne((r) => r.url === API_URL + '/api/admin/bibliotecas').flush([
      { idConta: 7, nome: 'X', status: 'Pendente', dataCriacao: '2026-10-12T14:00:00Z', email: 'a@a.com',
        tipo: 'Biblioteca', endereco: 'Rua A, 1', responsavel: 'Ana', telefone: null, descricao: null,
        horarioFuncionamento: null, fotoUrl: null, motivoRecusa: null },
    ]);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    (Array.from(el.querySelectorAll('button')).find((b) => b.textContent!.includes('Recusar')) as HTMLButtonElement).click();
    f.detectChanges();
    f.componentInstance.motivo.setValue('Endereço inválido');
    f.detectChanges();
    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    f.detectChanges();
    backend.expectOne(API_URL + '/api/admin/bibliotecas/7/recusar');
  });
});
