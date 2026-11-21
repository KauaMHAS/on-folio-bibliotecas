import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { nomeDoEstado } from '../../../core/config/estados';
import { AdminResumoService } from '../../../core/services/admin-resumo.service';

@Component({
  selector: 'pagina-painel-admin',
  imports: [RouterLink],
  templateUrl: './painel.page.html',
})
export class PainelPage {
  servico = inject(AdminResumoService);
  r = this.servico.resumo;
  nomeDoEstado = nomeDoEstado;

  // Barras dos estados, proporcionais ao estado com mais leitores
  estados = computed(() => {
    const lista = this.r()?.leitoresPorEstado ?? [];
    const maior = Math.max(1, ...lista.map((e) => e.total));
    return lista.slice(0, 8).map((e) => ({
      ...e,
      nome: e.estado ? nomeDoEstado(e.estado) : 'Sem estado',
      largura: Math.max(4, Math.round((e.total / maior) * 100)),
    }));
  });

  porcentagem(parte: number, total: number) {
    return total ? Math.round((parte / total) * 100) : 0;
  }
}
