import { StatusChamado } from '../../core/models/admin.model';

// Texto e cor da etiqueta de status de um chamado
export function rotuloStatus(s: StatusChamado): string {
  return s === 'Aberto' ? 'Aguardando suporte' : s === 'Respondido' ? 'Respondido' : 'Resolvido';
}

export function corStatus(s: StatusChamado): 'amarelo' | 'roxo' | 'verde' {
  return s === 'Aberto' ? 'amarelo' : s === 'Respondido' ? 'roxo' : 'verde';
}
