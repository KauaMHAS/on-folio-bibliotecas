export interface MeuCadastro {
  email: string;
  status: 'Pendente' | 'Aprovada' | 'Recusada';
  motivoRecusa: string | null;
  nome: string;
  endereco: string;
  estado: string | null; // sigla (RJ, SP...). Cadastros antigos podem vir sem estado
  tipo: string;
  telefone: string | null;
  responsavel: string;
  descricao: string | null;
  horarioFuncionamento: string | null;
  fotoUrl: string | null;
}
