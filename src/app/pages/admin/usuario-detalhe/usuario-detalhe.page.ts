import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { nomeDoEstado } from '../../../core/config/estados';
import { LeitorDetalheAdmin } from '../../../core/models/admin.model';
import { ApiService } from '../../../core/services/api.service';
import { mensagemDeErro } from '../../../shared/utils/mensagem-de-erro';
import { iniciais, tempoDesde } from '../../../shared/utils/tempo';

@Component({
  selector: 'pagina-usuario-admin',
  imports: [RouterLink],
  templateUrl: './usuario-detalhe.page.html',
})
export class UsuarioDetalhePage {
  private api = inject(ApiService);
  private destroyRef = inject(DestroyRef);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  nomeDoEstado = nomeDoEstado;
  tempoDesde = tempoDesde;
  iniciais = iniciais;

  u = signal<LeitorDetalheAdmin | null>(null);
  carregando = signal(false);
  erro = signal('');

  ofertados = computed(() => this.u()?.livros.filter((l) => l.ofertado).length ?? 0);

  // Bibliotecas e pontos onde o usuário já marcou encontros, com quantas vezes
  locais = computed(() => {
    const contagem = new Map<string, number>();
    for (const e of this.u()?.encontros ?? []) {
      if (e.status === 'Recusado' || e.status === 'Cancelado') continue;
      contagem.set(e.local, (contagem.get(e.local) ?? 0) + 1);
    }
    return [...contagem].map(([nome, vezes]) => ({ nome, vezes })).sort((a, b) => b.vezes - a.vezes);
  });

  constructor() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.erro.set('');
    this.api
      .leitor(this.id)
      .pipe(
        finalize(() => this.carregando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (u) => this.u.set(u),
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }

  dia(iso: string) {
    return new Date(iso).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  hora(iso: string) {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  classeStatus(s: string) {
    return s === 'Aceito' ? 'verde' : s === 'Proposto' ? 'amarelo' : 'vermelho';
  }
}
