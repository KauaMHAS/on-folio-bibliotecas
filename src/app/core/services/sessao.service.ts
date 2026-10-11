import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
type Area = 'biblioteca' | 'admin';
function ler(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}
@Injectable({ providedIn: 'root' })
export class SessaoService {
  private router = inject(Router);
  readonly token = signal(ler('saori_biblioteca_token'));
  readonly adminToken = signal(ler('saori_admin_token'));
  readonly logado = computed(() => !!this.token());
  readonly admin = computed(() => !!this.adminToken());
  guardar(token: string, area: Area = 'biblioteca') {
    if (!token) return;
    try {
      sessionStorage.setItem(`saori_${area}_token`, token);
    } catch {
      /* Sessão em memória. */
    }
    (area === 'admin' ? this.adminToken : this.token).set(token);
  }
  sair(area: Area = 'biblioteca') {
    try {
      sessionStorage.removeItem(`saori_${area}_token`);
    } catch {
      /* Sessão em memória. */
    }
    (area === 'admin' ? this.adminToken : this.token).set(null);
    void this.router.navigate(['/login'], {
      queryParams: area === 'admin' ? { area: 'admin' } : {},
    });
  }
}
