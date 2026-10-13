import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EditarCadastro } from '../../shared/components/editar-cadastro/editar-cadastro';
import { Component, OnInit, inject, signal } from '@angular/core';
import { nomeDoEstado } from '../../core/config/estados';
import { ApiService } from '../../core/services/api.service';
import { MeuCadastro } from '../../core/models/meu-cadastro.model';
import { SessaoService } from '../../core/services/sessao.service';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

@Component({
  selector: 'pagina-meu-espaco',
  imports: [EditarCadastro, RouterLink],
  templateUrl: './meu-espaco.page.html',
})
export class MeuEspacoPage implements OnInit {
  nomeDoEstado = nomeDoEstado;
  private destroyRef = inject(DestroyRef);
  private api = inject(ApiService);
  sessao = inject(SessaoService);

  editando = signal(false);
  sucesso = signal(false);
  aposSalvar() {
    this.editando.set(false);
    this.sucesso.set(true);
    this.carregar();
  }
  dados = signal<MeuCadastro | null>(null);
  carregando = signal(true);
  erro = signal('');

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.erro.set('');
    this.api
      .meuCadastro()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.dados.set(d);
          this.carregando.set(false);
        },
        error: (e) => {
          this.erro.set(mensagemDeErro(e));
          this.carregando.set(false);
        },
      });
  }
}
