import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, finalize, of, switchMap, tap } from 'rxjs';
import {
  CATEGORIAS_SUPORTE,
  ChamadoAdmin,
  StatusChamado,
} from '../../../core/models/admin.model';
import { AdminResumoService } from '../../../core/services/admin-resumo.service';
import { ApiService } from '../../../core/services/api.service';
import { mensagemDeErro } from '../../../shared/utils/mensagem-de-erro';
import { corStatus, rotuloStatus } from '../../../shared/utils/suporte';
import { tempoDesde } from '../../../shared/utils/tempo';

type FiltroStatus = '' | StatusChamado;

@Component({
  selector: 'pagina-suporte-admin',
  imports: [RouterLink],
  templateUrl: './suporte.page.html',
})
export class SuportePage {
  private api = inject(ApiService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  resumo = inject(AdminResumoService);

  readonly categorias = CATEGORIAS_SUPORTE;
  readonly abas: { status: FiltroStatus; rotulo: string }[] = [
    { status: 'Aberto', rotulo: 'Aguardando' },
    { status: 'Respondido', rotulo: 'Respondidos' },
    { status: 'Resolvido', rotulo: 'Resolvidos' },
    { status: '', rotulo: 'Todos' },
  ];
  rotuloStatus = rotuloStatus;
  corStatus = corStatus;
  tempoDesde = tempoDesde;

  status = signal<FiltroStatus>('Aberto');
  categoria = signal('');
  busca = signal('');
  lista = signal<ChamadoAdmin[]>([]);
  carregando = signal(false);
  erro = signal('');
  private pedidos = new Subject<void>();

  constructor() {
    const q = inject(ActivatedRoute).snapshot.queryParamMap;
    if (q.has('status')) this.status.set((q.get('status') ?? '') as FiltroStatus);
    this.categoria.set(q.get('categoria') ?? '');
    this.busca.set(q.get('busca') ?? '');

    this.pedidos
      .pipe(
        debounceTime(250),
        tap(() => {
          this.carregando.set(true);
          this.erro.set('');
        }),
        switchMap(() =>
          this.api.chamadosSuporte(this.status(), this.categoria(), this.busca()).pipe(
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

  contagem(s: FiltroStatus): number | null {
    const r = this.resumo.suporte();
    if (!r) return null;
    if (s === 'Aberto') return r.abertos;
    if (s === 'Respondido') return r.respondidos;
    if (s === 'Resolvido') return r.resolvidos;
    return r.abertos + r.respondidos + r.resolvidos;
  }

  trocarStatus(s: FiltroStatus) {
    this.status.set(s);
    this.atualizar();
  }

  aoFiltrarCategoria(c: string) {
    this.categoria.set(c);
    this.atualizar();
  }

  aoBuscar(valor: string) {
    this.busca.set(valor);
    this.atualizar();
  }

  recarregar() {
    this.resumo.recarregarSuporte();
    this.pedidos.next();
  }

  abrir(c: ChamadoAdmin) {
    void this.router.navigate(['/admin/suporte', c.idChamado]);
  }

  private atualizar() {
    const queryParams: Record<string, string | null> = {
      status: this.status() === 'Aberto' ? null : this.status(),
      categoria: this.categoria() || null,
      busca: this.busca().trim() || null,
    };
    void this.router.navigate([], { queryParams, replaceUrl: true });
    this.pedidos.next();
  }
}
