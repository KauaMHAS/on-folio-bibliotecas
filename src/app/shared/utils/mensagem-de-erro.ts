import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export function mensagemDeErro(e: unknown): string {
  if (e instanceof TimeoutError) return 'O servidor demorou mais de 60 segundos. Tente novamente.';
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return 'Não foi possível falar com o servidor';
    }
    const erro = (e.error as { erro?: string } | null)?.erro;
    if (erro) return erro;
    if (e.status === 404)
      return 'Esta função ainda não existe na API publicada. Atualize a API com as rotas novas e tente de novo.';
    return `Erro ${e.status}. Tente de novo.`;
  }
  return 'Algo deu errado. Tente de novo.';
}
