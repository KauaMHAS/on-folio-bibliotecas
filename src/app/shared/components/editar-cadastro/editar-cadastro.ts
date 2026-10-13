import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, input, output, signal, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ESTADOS } from '../../../core/config/estados';
import { ApiService } from '../../../core/services/api.service';
import { MeuCadastro } from '../../../core/models/meu-cadastro.model';
import { mensagemDeErro } from '../../utils/mensagem-de-erro';
const letras = (c: AbstractControl) =>
  (String(c.value).match(/\p{L}/gu)?.length ?? 0) >= 3 ? null : { minimo: true };
const minimo = (n: number) => (c: AbstractControl) =>
  String(c.value).trim().length >= n ? null : { minimo: true };
@Component({
  selector: 'editar-cadastro',
  imports: [ReactiveFormsModule],
  templateUrl: './editar-cadastro.html',
})
export class EditarCadastro implements OnInit {
  private destroyRef = inject(DestroyRef);
  dados = input.required<MeuCadastro>();
  salvo = output<void>();
  cancelar = output<void>();
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({
    nome: ['', letras],
    estado: ['', Validators.required],
    endereco: ['', minimo(8)],
    tipo: ['Biblioteca', Validators.required],
    telefone: [''],
    responsavel: ['', letras],
    horarioFuncionamento: [''],
    descricao: ['', Validators.maxLength(300)],
  });
  estados = ESTADOS;
  enviando = signal(false);
  erro = signal('');
  erroFoto = signal('');
  preview = signal('');
  private foto: File | null = null;
  ngOnInit() {
    const d = this.dados();
    this.form.patchValue({
      ...d,
      estado: d.estado || '',
      telefone: d.telefone || '',
      descricao: d.descricao || '',
      horarioFuncionamento: d.horarioFuncionamento || '',
    });
  }
  fotoEscolhida(event: Event) {
    const el = event.target as HTMLInputElement;
    const f = el.files?.[0];
    this.foto = null;
    this.preview.set('');
    this.erroFoto.set('');
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024) {
      this.erroFoto.set('Use JPG, PNG ou WEBP com até 5 MB.');
      el.value = '';
      return;
    }
    this.foto = f;
    const r = new FileReader();
    r.onload = () => this.preview.set(r.result as string);
    r.readAsDataURL(f);
  }
  salvar() {
    if (this.enviando()) return;
    if (this.form.invalid || this.erroFoto()) {
      this.form.markAllAsTouched();
      return;
    }
    const fd = new FormData();
    for (const [k, v] of Object.entries(this.form.getRawValue()))
      fd.append(k[0].toUpperCase() + k.slice(1), v.trim());
    if (this.foto) fd.append('Foto', this.foto);
    this.enviando.set(true);
    this.erro.set('');
    this.api
      .atualizar(fd)
      .pipe(finalize(() => this.enviando.set(false)))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.salvo.emit(), error: (e) => this.erro.set(mensagemDeErro(e)) });
  }
}
