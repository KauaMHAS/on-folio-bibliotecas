export interface ItemAgenda {
  idEncontro: number;
  dataHora: string; // ISO em UTC (ex.: 2026-10-20T17:30:00Z)
  leitorANome: string;
  livroATitulo: string;
  leitorBNome: string;
  livroBTitulo: string;
  trocaConcluida: boolean;
}
