import { Component, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AdminResumoService } from '../../core/services/admin-resumo.service';
import { SessaoService } from '../../core/services/sessao.service';

@Component({
  selector: 'layout-admin',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin">
      <header class="admin-topo">
        <div>
          <p class="eyebrow">Área da equipe</p>
          <h1>Administração</h1>
        </div>
        <button type="button" class="botao secundario pequeno" (click)="sessao.sair('admin')">
          Sair do admin
        </button>
      </header>
      <nav class="admin-abas" aria-label="Seções da administração">
        <a
          routerLink="/admin"
          routerLinkActive="ativa"
          [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page"
          >Painel</a
        >
        <a routerLink="/admin/bibliotecas" routerLinkActive="ativa" ariaCurrentWhenActive="page">
          Bibliotecas
          @if (resumo.resumo()?.bibliotecasPendentes; as n) {
            <span class="contador" [attr.aria-label]="n + ' pendentes'">{{ n }}</span>
          }
        </a>
        <a routerLink="/admin/usuarios" routerLinkActive="ativa" ariaCurrentWhenActive="page"
          >Usuários</a
        >
        <a routerLink="/admin/suporte" routerLinkActive="ativa" ariaCurrentWhenActive="page">
          Suporte
          @if (resumo.suporte()?.abertos; as n) {
            <span class="contador" [attr.aria-label]="n + ' chamados aguardando'">{{ n }}</span>
          }
        </a>
      </nav>
      <router-outlet />
    </div>
  `,
})
export class AdminLayout {
  resumo = inject(AdminResumoService);
  sessao = inject(SessaoService);
  constructor() {
    this.resumo.recarregar();
    this.resumo.recarregarSuporte();

    // No celular a barra de abas rola para o lado: deixa a aba atual sempre à vista
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => setTimeout(() => this.mostrarAbaAtiva()));
    // Os contadores chegam depois e alargam as abas: reposiciona quando chegarem
    effect(() => {
      this.resumo.resumo();
      this.resumo.suporte();
      setTimeout(() => this.mostrarAbaAtiva());
    });
  }

  private mostrarAbaAtiva() {
    const aba = document.querySelector<HTMLElement>('.admin-abas a.ativa');
    const barra = aba?.parentElement;
    if (!aba || !barra) return;
    barra.scrollLeft = aba.offsetLeft - (barra.clientWidth - aba.offsetWidth) / 2;
  }
}
