export interface MeuCadastro {
  email: string;
  status: 'Pendente' | 'Aprovada' | 'Recusada';
  motivoRecusa: string | null;
  nome: string;
  endereco: string;
  tipo: string;
  telefone: string | null;
  responsavel: string;
  descricao: string | null;
  horarioFuncionamento: string | null;
  fotoUrl: string | null;
}
