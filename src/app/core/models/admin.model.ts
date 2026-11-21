import { MeuCadastro } from './meu-cadastro.model';

export type CadastroAdmin = MeuCadastro & { idConta: number; dataCriacao: string };

export interface ResumoAdmin {
  leitores: number;
  leitoresAtivos7Dias: number;
  livros: number;
  livrosOfertados: number;
  matches: number;
  matchesConcluidos: number;
  encontrosProximos: number;
  encontrosRealizados: number;
  bibliotecasPendentes: number;
  bibliotecasAprovadas: number;
  bibliotecasRecusadas: number;
  leitoresPorEstado: { estado: string | null; total: number }[];
}

export interface LeitorAdmin {
  idLeitor: number;
  nome: string;
  email: string;
  estado: string | null;
  fotoUrl: string | null;
  ehAdmin: boolean;
  ultimoAcesso: string | null;
  totalLivros: number;
  totalMatches: number;
}

export interface LivroLeitorAdmin {
  idLivro: number;
  titulo: string;
  autor: string | null;
  ofertado: boolean;
  fotoUrl: string | null;
  pontoTroca: string | null;
}

export interface EncontroLeitorAdmin {
  idEncontro: number;
  dataHora: string;
  status: 'Proposto' | 'Aceito' | 'Recusado' | 'Cancelado' | string;
  local: string;
  livroA: string | null;
  livroB: string | null;
}

export interface LeitorDetalheAdmin extends LeitorAdmin {
  bio: string | null;
  matchesConcluidos: number;
  livros: LivroLeitorAdmin[];
  encontros: EncontroLeitorAdmin[];
}

export interface MatchBibliotecaAdmin {
  idEncontro: number;
  idMatch: number;
  dataHora: string;
  status: string;
  concluido: boolean;
  leitorAId: number;
  leitorA: string;
  leitorBId: number;
  leitorB: string;
  livroA: string | null;
  livroB: string | null;
}

export interface MatchesBibliotecaAdmin {
  total: number;
  proximos: number;
  realizados: number;
  concluidos: number;
  encontros: MatchBibliotecaAdmin[];
}
