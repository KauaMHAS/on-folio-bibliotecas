import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { nomeDoEstado } from '../../core/config/estados';
import { ApiService } from '../../core/services/api.service';
import { MeuCadastro } from '../../core/models/meu-cadastro.model';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';
type CadastroAdmin = MeuCadastro & { idConta: number; dataCriacao: string };
@Component({
  selector: 'pagina-admin',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './admin.page.html',
})
export class AdminPage {
  nomeDoEstado = nomeDoEstado;
  private destroyRef = inject(DestroyRef);
  private api = inject(ApiService);
  filtro = new FormControl('Pendente', { nonNullable: true });
  motivo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, (c) => (String(c.value).trim() ? null : { vazio: true })],
  });
  lista = signal<CadastroAdmin[]>([]);
  ocupado = signal(false);
  erro = signal('');
  sucesso = signal('');
  recusando = signal<number | null>(null);
  constructor() {
    this.carregar();
  }
  carregar() {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.filtro.disable();
    this.erro.set('');
    this.recusando.set(null);
    this.api
      .bibliotecas(this.filtro.getRawValue())
      .pipe(
        finalize(() => {
          this.ocupado.set(false);
          this.filtro.enable();
        }),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => this.lista.set(d),
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }
  abrirRecusa(id: number) {
    this.recusando.set(id);
    this.motivo.reset();
  }
  aprovar(id: number) {
    this.executar(id);
  }
  recusar(id: number) {
    if (this.motivo.invalid) {
      this.motivo.markAsTouched();
      return;
    }
    this.executar(id, this.motivo.value.trim());
  }
  private executar(id: number, motivo?: string) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.filtro.disable();
    this.erro.set('');
    this.sucesso.set('');
    (motivo ? this.api.recusar(id, motivo) : this.api.aprovar(id))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.ocupado.set(false);
          this.filtro.enable();
          this.sucesso.set(motivo ? 'Cadastro recusado.' : 'Cadastro aprovado.');
          this.carregar();
        },
        error: (e) => {
          this.ocupado.set(false);
          this.filtro.enable();
          this.erro.set(mensagemDeErro(e));
        },
      });
  }
}
