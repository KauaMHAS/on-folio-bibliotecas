# on-folio-bibliotecas

Projeto Angular 21 com componentes standalone, signals, formulários reativos e rotas carregadas sob demanda. A API é configurada somente em `src/app/core/config/api.config.ts`.

## Executar no Windows

Use Node.js 22.12 ou superior da linha 22, ou Node.js 24 LTS. Abra o terminal dentro da pasta `saori-site` (onde está `package.json`) e execute:

```bash
npm install
npx ng serve
```

Abra http://localhost:4200. Não abra `src/index.html` diretamente. Também é possível iniciar com `npm start`.

Para instalar exatamente as versões do arquivo de dependências, use `npm ci` no lugar de `npm install`.

```bash
npm run build
npm test -- --watch=false
```

O build fica em `dist/saori-site/browser`. Ao hospedar, configure o servidor para retornar `index.html` nas rotas da aplicação. O servidor da API precisa permitir via CORS o domínio do site (e `http://localhost:4200` durante desenvolvimento).

## Páginas e acesso

- `/`: apresentação e convite para cadastrar uma biblioteca.
- `/cadastro`: formulário, validações, foto opcional, aceite e confirmação de envio.
- `/login`: acesso da biblioteca.
- `/meu-espaco`: dados privados, status, motivo da recusa, atualização e edição.
- `/login?area=admin`: login da equipe usando uma conta de leitor do aplicativo com `ehAdmin: true`.
- `/admin`: lista filtrada, aprovação e recusa com motivo obrigatório.
- `/termos` e `/privacidade`: textos curtos usados no aceite.

A edição de nome ou endereço informa a necessidade de nova análise; quem aplica essa regra e retorna o status é a API. O botão Atualizar consulta novamente o cadastro. Após salvar uma edição ou uma decisão administrativa, os dados são consultados novamente.

## Estrutura

```text
src/
  app/
    app.config.ts
    app.routes.ts
    raiz.ts
    raiz.html
    core/
      config/api.config.ts
      guards/guards.ts
      interceptors/
        auth.interceptor.ts
        auth.interceptor.spec.ts
      models/meu-cadastro.model.ts
      services/
        api.service.ts
        sessao.service.ts
        requisicoes.service.ts
    pages/
      inicio/
      login/
      cadastro/
      meu-espaco/
      admin/
      termos/
      privacidade/
    shared/
      components/editar-cadastro/
      utils/mensagem-de-erro.ts
    tests/fluxos.spec.ts
  main.ts
  index.html
  styles.css
```

Cada pasta de página contém o TypeScript e o HTML correspondentes. `core` reúne configuração da API, serviços, modelo, guards e interceptor. `shared` contém o editor de cadastro e a função de mensagens de erro. O teste do interceptor fica ao lado da implementação; os testes que atravessam várias páginas ficam em `tests`.

A raiz de `app` mantém somente a estrutura principal e a configuração de inicialização e rotas. `styles.css` permanece global para preservar o tema compartilhado. A organização não altera rotas, funcionalidades ou aparência.

## Correção da tela cinza

`main.ts` inicializava `Raiz`, com seletor `saori-raiz`, mas `index.html` continha `app-root`. O seletor foi corrigido para `app-root`. Os arquivos de exemplo da aplicação inicial foram retirados, e a rota `/` agora tem uma página inicial real.

## Cuidados já implementados

Tokens separados e enviados apenas à origem exata da API; nenhum token em cadastro ou login. FormData sem Content-Type manual. Mensagem específica para credenciais inválidas, rede indisponível e timeout. Pedidos são cancelados ao sair da página. Botões de envio bloqueiam duplicidade. Senhas não são registradas e são limpas após sucesso. Dados de contato não aparecem na página pública. Guards controlam a navegação; a API continua responsável por verificar a autorização em cada requisição.

## Validação e limites

Compilação de produção e testes automatizados executados no ambiente de desenvolvimento. Os testes usam respostas simuladas: não foram criadas contas nem feitas aprovações/recusas na API real. Sem credenciais, a integração completa com contas reais ainda precisa ser conferida. O navegador de teste não pôde ser instalado neste ambiente, portanto não foi feita verificação visual real em 360 px; o CSS inclui regras para essa largura.

O ZIP contém o código-fonte completo, configurações, testes e lockfile. `node_modules`, `.angular`, `dist` e arquivos de controle de versão não são incluídos: são dependências/cache/saídas regeneradas pelos comandos acima, evitando carregar arquivos específicos do Windows para outros sistemas.
