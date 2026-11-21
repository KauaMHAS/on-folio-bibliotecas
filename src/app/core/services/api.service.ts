import { MeuCadastro } from '../models/meu-cadastro.model';
import {
  CadastroAdmin,
  LeitorAdmin,
  LeitorDetalheAdmin,
  MatchesBibliotecaAdmin,
  ResumoAdmin,
} from '../models/admin.model';
import { ItemAgenda } from '../models/agenda.model';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '../config/api.config';



@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  login(email: string, senha: string) {
    return this.http.post<{ token: string; status: string }>(`${API_URL}/api/biblioteca/login`, {
      email,
      senha,
    });
  }

  // Com FormData, não defina o Content-Type: o navegador coloca o "boundary" sozinho
  cadastrar(dados: FormData) {
    return this.http.post<{ mensagem: string }>(`${API_URL}/api/biblioteca/cadastro`, dados);
  }

  loginAdmin(email: string, senha: string) {
    return this.http.post<{
      token: string;
      leitor: { idLeitor: number; nome: string; email: string; ehAdmin: boolean };
    }>(`${API_URL}/api/auth/login`, { email, senha });
  }
  atualizar(dados: FormData) {
    return this.http.put<{ status: MeuCadastro['status'] }>(
      `${API_URL}/api/biblioteca/meu-cadastro`,
      dados,
    );
  }
  bibliotecas(status: string) {
    return this.http.get<CadastroAdmin[]>(
      `${API_URL}/api/admin/bibliotecas`,
      { params: { status } },
    );
  }
  aprovar(id: number) {
    return this.http.post<void>(`${API_URL}/api/admin/bibliotecas/${id}/aprovar`, null);
  }
  recusar(id: number, motivo: string) {
    return this.http.post<void>(`${API_URL}/api/admin/bibliotecas/${id}/recusar`, { motivo });
  }
  reconsiderar(id: number) {
    return this.http.post<void>(`${API_URL}/api/admin/bibliotecas/${id}/reconsiderar`, null);
  }
  matchesDaBiblioteca(id: number) {
    return this.http.get<MatchesBibliotecaAdmin>(`${API_URL}/api/admin/bibliotecas/${id}/matches`);
  }
  resumoAdmin() {
    return this.http.get<ResumoAdmin>(`${API_URL}/api/admin/resumo`);
  }
  leitores(busca = '', estado = '') {
    const params: Record<string, string> = {};
    if (busca.trim()) params['busca'] = busca.trim();
    if (estado) params['estado'] = estado;
    return this.http.get<LeitorAdmin[]>(`${API_URL}/api/admin/leitores`, { params });
  }
  leitor(id: number) {
    return this.http.get<LeitorDetalheAdmin>(`${API_URL}/api/admin/leitores/${id}`);
  }
  agenda(passados: boolean) {
    return this.http.get<ItemAgenda[]>(`${API_URL}/api/biblioteca/agenda`, {
      params: { passados },
    });
  }
  meuCadastro() {
    return this.http.get<MeuCadastro>(`${API_URL}/api/biblioteca/meu-cadastro`);
  }
}
