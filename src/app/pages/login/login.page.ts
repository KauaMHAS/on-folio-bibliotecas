import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { SessaoService } from '../../core/services/sessao.service';
import { mensagemDeErro } from '../../shared/utils/mensagem-de-erro';

@Component({
  selector: 'pagina-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private destroyRef = inject(DestroyRef);
  admin = signal(false);
  constructor() {
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((p) => {
        this.admin.set(p.get('area') === 'admin');
        this.erro.set('');
      });
  }
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private sessao = inject(SessaoService);
  private router = inject(Router);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required]],
  });

  enviando = signal(false);
  erro = signal('');

  entrar() {
    if (this.enviando()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.erro.set('');
    this.enviando.set(true);
    const { email, senha } = this.form.getRawValue();

    const pedido: Observable<{ token: string; leitor?: { ehAdmin: boolean } }> = this.admin()
      ? this.api.loginAdmin(email.trim(), senha)
      : this.api.login(email.trim(), senha);
    pedido.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.form.controls.senha.reset();
        if (this.admin() && r.leitor?.ehAdmin !== true) {
          this.erro.set('Esta conta não tem permissão de administrador.');
          return;
        }
        this.sessao.guardar(r.token, this.admin() ? 'admin' : 'biblioteca');
        void this.router.navigateByUrl(this.admin() ? '/admin' : '/meu-espaco');
      },
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(
          e instanceof HttpErrorResponse && e.status === 401
            ? 'E-mail ou senha inválidos.'
            : mensagemDeErro(e),
        );
      },
    });
  }
}
