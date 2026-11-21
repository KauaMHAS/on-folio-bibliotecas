import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { nomeDoEstado } from '../../core/config/estados';
import { CadastroAdmin, MatchesBibliotecaAdmin } from '../../core/models/admin.model';
import { ApiService } from '../../core/services/api.service';
import { AdminResumoService } from '../../core/services/admin-resumo.service';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

type Status = CadastroAdmin['status'];
interface PainelMatches {
  carregando: boolean;
  erro: string;
  dados: MatchesBibliotecaAdmin | null;
}
const STATUS: Status[] = ['Pendente', 'Aprovada', 'Recusada'];

@Component({
  selector: 'pagina-admin',
  imports: [ReactiveFormsModule, DatePipe, RouterLink],
  templateUrl: './admin.page.html',
})
export class AdminPage {
  nomeDoEstado = nomeDoEstado;
  readonly abas: { status: Status; rotulo: string }[] = [
    { status: 'Pendente', rotulo: 'Pendentes' },
    { status: 'Aprovada', rotulo: 'Aprovadas' },
    { status: 'Recusada', rotulo: 'Recusadas' },
  ];
  private destroyRef = inject(DestroyRef);
  private api = inject(ApiService);
  private router = inject(Router);
  resumo = inject(AdminResumoService);

  status = signal<Status>('Pendente');
  busca = signal('');
  motivo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, (c) => (String(c.value).trim() ? null : { vazio: true })],
  });
  lista = signal<CadastroAdmin[]>([]);
  ocupado = signal(false);
  erro = signal('');
  sucesso = signal('');
  recusando = signal<number | null>(null);
  // Matches abertos em cada cartão, pelo id da conta
  matches = signal<Record<number, PainelMatches>>({});

  // Busca na lista já carregada: nome, e-mail, responsável, cidade/endereço ou estado
  filtrada = computed(() => {
    const termo = normalizar(this.busca());
    if (!termo) return this.lista();
    return this.lista().filter((d) =>
      normalizar(
        [d.nome, d.email, d.responsavel, d.endereco, d.estado, nomeDoEstado(d.estado)].join(' '),
      ).includes(termo),
    );
  });

  constructor() {
    const inicial = inject(ActivatedRoute).snapshot.queryParamMap.get('status') as Status | null;
    if (inicial && STATUS.includes(inicial)) this.status.set(inicial);
    this.carregar();
  }

  contagem(s: Status): number | null {
    const r = this.resumo.resumo();
    if (!r) return null;
    return s === 'Pendente'
      ? r.bibliotecasPendentes
      : s === 'Aprovada'
        ? r.bibliotecasAprovadas
        : r.bibliotecasRecusadas;
  }

  trocarStatus(s: Status) {
    if (this.ocupado() || s === this.status()) return;
    this.status.set(s);
    this.sucesso.set('');
    void this.router.navigate([], { queryParams: { status: s }, replaceUrl: true });
    this.carregar();
  }

  carregar() {
    if (this.ocupado()) return;
    this.matches.set({});
    this.ocupado.set(true);
    this.erro.set('');
    this.recusando.set(null);
    this.api
      .bibliotecas(this.status())
      .pipe(
        finalize(() => this.ocupado.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (d) => this.lista.set(d),
        error: (e) => this.erro.set(mensagemDeErro(e)),
      });
  }

  alternarMatches(id: number) {
    const atual = { ...this.matches() };
    if (atual[id]) {
      delete atual[id];
      this.matches.set(atual);
      return;
    }
    this.matches.set({ ...atual, [id]: { carregando: true, erro: '', dados: null } });
    this.api
      .matchesDaBiblioteca(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dados) => this.atualizarMatches(id, { carregando: false, erro: '', dados }),
        error: (e) =>
          this.atualizarMatches(id, { carregando: false, erro: mensagemDeErro(e), dados: null }),
      });
  }

  private atualizarMatches(id: number, valor: PainelMatches) {
    if (!this.matches()[id]) return; // fechado antes de responder
    this.matches.set({ ...this.matches(), [id]: valor });
  }

  quando(iso: string) {
    const d = new Date(iso);
    return (
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' · ' +
      d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
  }

  classeStatus(s: string) {
    return s === 'Aceito' ? 'verde' : s === 'Proposto' ? 'amarelo' : 'vermelho';
  }

  abrirRecusa(id: number) {
    this.recusando.set(id);
    this.motivo.reset();
  }

  aprovar(d: CadastroAdmin) {
    this.executar(this.api.aprovar(d.idConta), `“${d.nome}” foi aprovada e já aparece no app.`);
  }

  recusar(d: CadastroAdmin) {
    if (this.motivo.invalid) {
      this.motivo.markAsTouched();
      return;
    }
    this.executar(
      this.api.recusar(d.idConta, this.motivo.value.trim()),
      `“${d.nome}” foi recusada.`,
    );
  }

  reconsiderar(d: CadastroAdmin) {
    this.executar(
      this.api.reconsiderar(d.idConta),
      `“${d.nome}” voltou para os pendentes.`,
    );
  }

  private executar(acao: Observable<void>, mensagem: string) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.erro.set('');
    this.sucesso.set('');
    acao.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.sucesso.set(mensagem);
        this.resumo.recarregar();
        this.carregar();
      },
      error: (e) => {
        this.ocupado.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}

function normalizar(texto: string | null | undefined) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
