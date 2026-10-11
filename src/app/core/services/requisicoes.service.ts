import { Injectable, signal } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class RequisicoesService {
  readonly lentas = signal(0);
  iniciar() {
    let lenta = false;
    const id = setTimeout(() => {
      lenta = true;
      this.lentas.update((n) => n + 1);
    }, 4000);
    return () => {
      clearTimeout(id);
      if (lenta) this.lentas.update((n) => n - 1);
    };
  }
}
