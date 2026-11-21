import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, finalize, switchMap, tap, catchError, of } from 'rxjs';
import { ESTADOS, nomeDoEstado } from '../../../core/config/estados';
import { LeitorAdmin } from '../../../core/models/admin.model';
import { ApiService } from '../../../core/services/api.service';
import { mensagemDeErro } from '../../../shared/utils/mensagem-de-erro';
import { iniciais, tempoDesde } from '../../../shared/utils/tempo';

type Ordem = 'nome' | 'acesso' | 'livros' | 'matches';

@Component({
  selector: 'pagina-usuarios-admin',
  imports: [RouterLink],
  templateUrl: './usuarios.page.html',
})
export class UsuariosPage {
  private api = inject(ApiService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  readonly estados = ESTADOS;
  nomeDoEstado = nomeDoEstado;
  tempoDesde = tempoDesde;
  iniciais = iniciais;

  busca = signal('');
  estado = signal('');
  ordem = signal<Ordem>('nome');
  lista = signal<LeitorAdmin[]>([]);
  carregando = signal(false);
  erro = signal('');
  private pedidos = new Subject<void>();

  ordenada = computed(() => {
    const l = [...this.lista()];
    const data = (x: LeitorAdmin) => (x.ultimoAcesso ? Date.parse(x.ultimoAcesso) : 0);
    switch (this.ordem()) {
      case 'acesso':
        return l.sort((a, b) => data(b) - data(a));
      case 'livros':
        return l.sort((a, b) => b.totalLivros - a.totalLivros);
      case 'matches':
        return l.sort((a, b) => b.totalMatches - a.totalMatches);
      default:
        return l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    }
  });

  constructor() {
    const q = inject(ActivatedRoute).snapshot.queryParamMap;
    this.busca.set(q.get('busca') ?? '');
    this.estado.set(q.get('estado') ?? '');

    this.pedidos
      .pipe(
        debounceTime(300),
        tap(() => {
          this.carregando.set(true);
          this.erro.set('');
        }),
        switchMap(() =>
          this.api.leitores(this.busca(), this.estado()).pipe(
            catchError((e) => {
              this.erro.set(mensagemDeErro(e));
              return of(null);
            }),
            finalize(() => this.carregando.set(false)),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((l) => {
        if (l) this.lista.set(l);
      });
    this.pedidos.next();
  }

  aoBuscar(valor: string) {
    this.busca.set(valor);
    this.atualizarUrl();
    this.pedidos.next();
  }

  aoFiltrarEstado(valor: string) {
    this.estado.set(valor);
    this.atualizarUrl();
    this.pedidos.next();
  }

  recarregar() {
    this.pedidos.next();
  }

  abrir(u: LeitorAdmin) {
    void this.router.navigate(['/admin/usuarios', u.idLeitor]);
  }

  private atualizarUrl() {
    const queryParams: Record<string, string | null> = {
      busca: this.busca().trim() || null,
      estado: this.estado() || null,
    };
    void this.router.navigate([], { queryParams, replaceUrl: true });
  }

  // Planilha com a lista que está na tela (abre no Excel e no Google Planilhas)
  exportarCsv() {
    const cab = ['ID', 'Nome', 'E-mail', 'Estado', 'Livros', 'Matches', 'Último acesso', 'Admin'];
    const linhas = this.ordenada().map((u) => [
      u.idLeitor,
      u.nome,
      u.email,
      u.estado ?? '',
      u.totalLivros,
      u.totalMatches,
      u.ultimoAcesso ? new Date(u.ultimoAcesso).toLocaleString('pt-BR') : '',
      u.ehAdmin ? 'Sim' : 'Não',
    ]);
    const csv = [cab, ...linhas]
      .map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usuarios-saori-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
