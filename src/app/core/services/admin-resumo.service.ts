import { Injectable, inject, signal } from '@angular/core';
import { ResumoAdmin, ResumoSuporte } from '../models/admin.model';
import { ApiService } from './api.service';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

// Guarda o resumo do painel para as abas (ex.: o número de pendentes na aba Bibliotecas)
@Injectable({ providedIn: 'root' })
export class AdminResumoService {
  private api = inject(ApiService);
  readonly resumo = signal<ResumoAdmin | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly suporte = signal<ResumoSuporte | null>(null);

  // Chamados esperando resposta (contador da aba Suporte). Separado do resumo do painel.
  recarregarSuporte() {
    this.api.resumoSuporte().subscribe({
      next: (r) => this.suporte.set(r),
      error: () => this.suporte.set(null), // API ainda sem a rota: só não mostra o número
    });
  }

  recarregar() {
    this.carregando.set(true);
    this.erro.set('');
    this.api.resumoAdmin().subscribe({
      next: (r) => {
        this.resumo.set(r);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }
}
