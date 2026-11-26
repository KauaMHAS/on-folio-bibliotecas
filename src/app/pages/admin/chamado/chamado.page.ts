import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ChamadoAdminDetalhe, StatusChamado } from '../../../core/models/admin.model';
import { nomeDoEstado } from '../../../core/config/estados';
import { AdminResumoService } from '../../../core/services/admin-resumo.service';
import { ApiService } from '../../../core/services/api.service';
import { mensagemDeErro } from '../../../shared/utils/mensagem-de-erro';
import { corStatus, rotuloStatus } from '../../../shared/utils/suporte';
import { iniciais, tempoDesde } from '../../../shared/utils/tempo';

@Component({
  selector: 'pagina-chamado-admin',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './chamado.page.html',
})
export class ChamadoPage {
  private api = inject(ApiService);
  private resumo = inject(AdminResumoService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  private conversa = viewChild<ElementRef<HTMLElement>>('conversa');

  rotuloStatus = rotuloStatus;
  corStatus = corStatus;
  tempoDesde = tempoDesde;
  iniciais = iniciais;
  nomeDoEstado = nomeDoEstado;

  c = signal<ChamadoAdminDetalhe | null>(null);
  erro = signal('');
  enviando = signal(false);

  readonly maxTexto = 2000;
  resposta = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(this.maxTexto)],
  });

  // Respostas prontas para agilizar (o texto pode ser editado antes de enviar)
  readonly modelos = [
    'Olá! Obrigado por entrar em contato. Já estamos verificando o seu caso e voltamos em breve.',
    'Pode tentar sair da conta e entrar de novo? Se o problema continuar, nos avise por aqui.',
    'Resolvemos o problema. Se precisar de mais alguma coisa, é só responder este chamado.',
  ];

  constructor() {
    this.carregar();
  }

  carregar() {
    this.erro.set('');
    this.api.chamadoSuporte(this.id).subscribe({
      next: (c) => this.mostrar(c),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  usarModelo(texto: string) {
    this.resposta.setValue(texto);
  }

  enviar(resolverDepois = false) {
    const texto = this.resposta.value.trim();
    if (!texto || this.resposta.invalid || this.enviando()) {
      this.resposta.markAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set('');
    this.api.responderChamado(this.id, texto).subscribe({
      next: (c) => {
        this.resposta.reset('');
        this.enviando.set(false);
        this.mostrar(c);
        if (resolverDepois) this.alterarStatus('Resolvido');
        else this.resumo.recarregarSuporte();
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }

  alterarStatus(status: StatusChamado) {
    this.enviando.set(true);
    this.api.alterarStatusChamado(this.id, status).subscribe({
      next: (c) => {
        this.enviando.set(false);
        this.mostrar(c);
        this.resumo.recarregarSuporte();
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }

  private mostrar(c: ChamadoAdminDetalhe) {
    this.c.set(c);
    // Depois de desenhar, rola a conversa até a última mensagem
    setTimeout(() => {
      const el = this.conversa()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  dataHora(iso: string) {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }
}
