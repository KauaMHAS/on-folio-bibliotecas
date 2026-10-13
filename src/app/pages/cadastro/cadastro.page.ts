import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ESTADOS } from '../../core/config/estados';
import { ApiService } from '../../core/services/api.service';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

function senhasIguais(grupo: AbstractControl): ValidationErrors | null {
  const senha = grupo.get('senha')?.value;
  const confirmar = grupo.get('confirmarSenha')?.value;
  return senha === confirmar ? null : { senhasDiferentes: true };
}

@Component({
  selector: 'pagina-cadastro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './cadastro.page.html',
})
export class CadastroPage {
  private destroyRef = inject(DestroyRef);
  private fb = inject(FormBuilder);
  private api = inject(ApiService);

  estados = ESTADOS;

  form = this.fb.nonNullable.group(
    {
      nome: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          (c: AbstractControl) =>
            (String(c.value).match(/\p{L}/gu)?.length ?? 0) >= 3 ? null : { minimo: true },
        ],
      ],
      tipo: ['Biblioteca'],
      telefone: [''],
      estado: ['', Validators.required],
      endereco: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          (c: AbstractControl) => (String(c.value).trim().length >= 8 ? null : { minimo: true }),
        ],
      ],
      horarioFuncionamento: [''],
      descricao: ['', Validators.maxLength(300)],
      termos: [false, Validators.requiredTrue],
      responsavel: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          (c: AbstractControl) =>
            (String(c.value).match(/\p{L}/gu)?.length ?? 0) >= 3 ? null : { minimo: true },
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(8)]],
      confirmarSenha: ['', [Validators.required]],
    },
    { validators: senhasIguais },
  );

  private foto: File | null = null;
  fotoPreview = signal<string | null>(null);
  erroFoto = signal('');

  enviando = signal(false);
  concluido = signal(false);
  erro = signal('');

  invalido(campo: 'nome' | 'estado' | 'endereco' | 'responsavel' | 'email' | 'senha') {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  aoEscolherFoto(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;

    this.foto = null;
    this.fotoPreview.set(null);
    this.erroFoto.set('');
    if (!arquivo) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
      this.erroFoto.set('Use uma foto JPG, PNG ou WEBP.');
      input.value = '';
      return;
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      this.erroFoto.set('A foto deve ter no máximo 5 MB.');
      input.value = '';
      return;
    }

    this.foto = arquivo;
    const leitor = new FileReader();
    leitor.onload = () => this.fotoPreview.set(leitor.result as string);
    leitor.readAsDataURL(arquivo);
  }

  enviar() {
    if (this.enviando()) return;
    if (this.form.invalid || this.erroFoto()) {
      this.form.markAllAsTouched();
      this.erro.set('Confira os campos destacados.');
      return;
    }

    const v = this.form.getRawValue();
    const dados = new FormData();
    dados.append('Nome', v.nome.trim());
    dados.append('Tipo', v.tipo);
    dados.append('Telefone', v.telefone.trim());
    dados.append('Estado', v.estado);
    dados.append('Endereco', v.endereco.trim());
    dados.append('HorarioFuncionamento', v.horarioFuncionamento.trim());
    dados.append('Descricao', v.descricao.trim());
    dados.append('Responsavel', v.responsavel.trim());
    dados.append('Email', v.email.trim());
    dados.append('Senha', v.senha);
    if (this.foto) dados.append('Foto', this.foto);

    this.erro.set('');
    this.enviando.set(true);

    this.api
      .cadastrar(dados)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.form.controls.senha.reset();
          this.form.controls.confirmarSenha.reset();
          this.concluido.set(true);
          window.scrollTo({ top: 0 });
        },
        error: (e) => {
          this.enviando.set(false);
          this.erro.set(mensagemDeErro(e));
        },
      });
  }
}
