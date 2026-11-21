import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
  }
}
