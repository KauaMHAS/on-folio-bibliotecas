import { Routes } from '@angular/router';
import { exigeAdmin, exigeLogin, soVisitante } from './core/guards/guards';
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
    title: 'On-Fólio - Bibliotecas',
  },
  {
    path: 'login',
    canActivate: [soVisitante],
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
    title: 'Entrar',
  },
  {
    path: 'cadastro',
    canActivate: [soVisitante],
    loadComponent: () => import('./pages/cadastro/cadastro.page').then((m) => m.CadastroPage),
    title: 'Cadastrar biblioteca',
  },
  {
    path: 'meu-espaco',
    canActivate: [exigeLogin],
    loadComponent: () => import('./pages/meu-espaco/meu-espaco.page').then((m) => m.MeuEspacoPage),
    title: 'Meu espaço',
  },
  {
    path: 'agenda',
    canActivate: [exigeLogin],
    loadComponent: () => import('./pages/agenda/agenda.page').then((m) => m.AgendaPage),
    title: 'Agenda de encontros',
  },
  {
    path: 'admin',
    canActivate: [exigeAdmin],
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage),
    title: 'Administração',
  },
  {
    path: 'termos',
    loadComponent: () => import('./pages/termos/termos.page').then((m) => m.TermosPage),
    title: 'Termos de Uso',
  },
  {
    path: 'privacidade',
    loadComponent: () => import('./pages/privacidade/privacidade.page').then((m) => m.PrivacidadePage),
    title: 'Política de Privacidade',
  },
  { path: '**', redirectTo: '' },
];
