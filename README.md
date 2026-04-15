# suporte-ia-front

Frontend Angular 18 do projeto **[suporte-ia](https://github.com/perracini/suporte-ia)** — plataforma portfolio de tickets com triagem assincrona por IA (Llama/Ollama), eventos Kafka e DLQ com replay.

Stack: **Angular 18** (standalone components, signals, lazy routes), **Angular Material (Azure Blue)**, **RxJS** para polling, JWT no `localStorage`.

## Rodando local (backend + frontend juntos)

### 1. Backend

```bash
cd ../suporte-ia
mvn spring-boot:run
```

O backend embute Postgres (Zonky) e Kafka (KRaft) no proprio processo — nao precisa de Docker nem de servicos externos. Sobe em `http://localhost:8080` e ja popula 3 usuarios + 3 tickets via `DataSeeder`:

| Usuario   | Senha       | Papel  |
|-----------|-------------|--------|
| admin     | admin123    | ADMIN  |
| agente    | agente123   | AGENT  |
| cliente   | cliente123  | CLIENT |

Opcionalmente, rode o Ollama com `llama3.2` em `http://localhost:11434` para ver a triagem real da IA. Sem ele, o pipeline cai no fallback polimorfico via DLQ — e essa tambem e uma tela do app.

### 2. Frontend

```bash
npm install
npm start
```

Dev server em `http://localhost:4200`, com HMR. O backend ja libera CORS pra essa origem em [`SecurityConfig`](https://github.com/perracini/suporte-ia/blob/main/src/main/java/com/eneng/suporte/security/SecurityConfig.java).

## Funcionalidades

- **Login / Registro** — register sempre cria usuario com papel `CLIENT`; agente e admin so pelo seeder.
- **Home / Dashboard** — contagem de tickets abertos, HIGH/CRITICAL, e com triagem IA.
- **Lista de tickets** — tabela Material com filtros por tipo/status/prioridade e paginacao.
- **Detalhe do ticket** — painel de triagem da IA que faz <em>polling</em> a cada 3s ate a analise chegar (ou ate o fallback via DLQ popular a prioridade). Exibe categoria sugerida, confianca, modelo e rascunho de resposta. Mostra secao de comentarios e, para AGENT/ADMIN, botao de assumir e selector de status.
- **Criar ticket** — um unico formulario que muda os campos conforme o tipo (`BUG` → severidade, versao, passos; `FEATURE` → valor de negocio, versao alvo; `QUESTION` → categoria).
- **Admin DLQ** — tela de portfolio: lista eventos pendentes na fila in-memory da DLQ, explica em detalhe o fluxo `ticket.created` → retry exponencial → `ticket.created.DLT` → fallback polimorfico, e permite reprocessar tudo de uma vez via `POST /api/v1/admin/dlq/replay`. So ADMIN ve no menu lateral.

## Arquitetura

```
src/app/
├── core/
│   ├── api/           # services HttpClient por recurso (AuthApi, TicketsApi, CommentsApi, AdminApi)
│   ├── auth/          # AuthService (signals + localStorage), authGuard, roleGuard
│   ├── interceptors/  # jwtInterceptor, errorInterceptor (ProblemDetail -> snackbar)
│   └── models/        # tipos TS espelhando os records do backend
├── features/
│   ├── auth/          # LoginPage, RegisterPage
│   ├── shell/         # AppShellComponent (sidenav + toolbar + roteamento filho)
│   ├── home/          # HomePage (dashboard)
│   ├── tickets/       # TicketsListPage, TicketDetailPage, TicketCreatePage
│   └── admin/         # DlqPage
├── app.component.ts   # casca com <router-outlet>
├── app.config.ts      # providers (HttpClient + interceptors, router, animations)
└── app.routes.ts      # rotas lazy com auth/role guards
```

Decisoes-chave:

- **Standalone components** em tudo — zero NgModules.
- **Signals** (`signal`, `computed`) para estado local e autenticacao, sem lib de estado global.
- **Lazy loading por pagina** via `loadComponent`, cada rota vira um chunk proprio.
- **Sessao no localStorage** com checagem de expiracao em toda leitura do token.
- **Polling com RxJS** (`interval` + `switchMap` + `takeWhile`) no detalhe do ticket, parando sozinho quando a IA responde.

## Build

```bash
npm run build
```

Artefatos em `dist/suporte-ia-front/`.

## Observacoes

- Este projeto e um portfolio — nao esta deployado em lugar nenhum, roda 100% local.
- O backend usa Postgres/Kafka embarcados, entao nenhum servico externo e obrigatorio (exceto Ollama, que e opcional).
