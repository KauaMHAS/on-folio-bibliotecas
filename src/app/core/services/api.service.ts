import { MeuCadastro } from '../models/meu-cadastro.model';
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
    return this.http.get<(MeuCadastro & { idConta: number; dataCriacao: string })[]>(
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
  agenda(passados: boolean) {
    return this.http.get<ItemAgenda[]>(`${API_URL}/api/biblioteca/agenda`, {
      params: { passados },
    });
  }
  meuCadastro() {
    return this.http.get<MeuCadastro>(`${API_URL}/api/biblioteca/meu-cadastro`);
  }
}
