import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { RequisicoesService } from './core/services/requisicoes.service';
import { SessaoService } from './core/services/sessao.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './raiz.html',
})
export class Raiz {
  requisicoes = inject(RequisicoesService);
  sessao = inject(SessaoService);
}
