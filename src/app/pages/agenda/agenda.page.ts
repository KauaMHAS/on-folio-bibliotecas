import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { ItemAgenda } from '../../core/models/agenda.model';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

type Aba = 'proximos' | 'passados';

@Component({
  selector: 'pagina-agenda',
  imports: [RouterLink],
  templateUrl: './agenda.page.html',
})
export class AgendaPage {
  private destroyRef = inject(DestroyRef);
  private api = inject(ApiService);
  private pedido = 0; // ignora respostas antigas se a pessoa trocar de aba rápido

  aba = signal<Aba>('proximos');
  itens = signal<ItemAgenda[]>([]);
  carregando = signal(false);
  erro = signal('');

  constructor() {
    this.carregar();
  }

  trocarAba(aba: Aba) {
    if (this.aba() === aba) return;
    this.aba.set(aba);
    this.carregar();
  }

  carregar() {
    const atual = ++this.pedido;
    this.carregando.set(true);
    this.erro.set('');
    this.api
      .agenda(this.aba() === 'passados')
      .pipe(
        finalize(() => {
          if (atual === this.pedido) this.carregando.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lista) => {
          if (atual === this.pedido) this.itens.set(lista);
        },
        error: (e) => {
          if (atual !== this.pedido) return;
          this.itens.set([]);
          this.erro.set(mensagemDeErro(e));
        },
      });
  }

  // Horário no fuso do navegador de quem está vendo (a API entrega em UTC)
  dia(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
    });
  }

  hora(iso: string): string {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
}
