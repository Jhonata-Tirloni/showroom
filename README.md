# Showroom — Galeria governada de HTML

Um único lugar para publicar, versionar e controlar o acesso aos arquivos HTML da equipe (painéis, simuladores, documentos).

- **Envio** de arquivos `.html`/`.htm` (até 10 MB) com **tag obrigatória**: Dados, Simuladores, Descritivos ou Outros.
- **Público** (todos os usuários logados) ou **Privado** (dono + pessoas escolhidas + administradores).
- **Versionamento automático**: cada envio vira uma nova versão; as **4 mais recentes** são mantidas; é possível visualizar e restaurar versões antigas.
- **Exclusão lógica**: o arquivo sai da galeria; um administrador pode restaurar ou remover definitivamente.
- **Administração**: usuários (criar, promover, desativar, redefinir senha), todos os arquivos (inclusive privados), transferência de dono e configuração do banco.
- **Banco**: SQLite local por padrão; PostgreSQL (dados) e MongoDB (arquivos) configuráveis pela tela **Configurações**.

## Começando

Requisitos: **Node.js 20.11+** (testado no 24).

```bash
npm install
npm run dev          # http://localhost:3000
```

Na primeira execução a aplicação abre a tela **Instalação** para criar o administrador. Essa tela é bloqueada depois que o primeiro usuário existe.

Os dados ficam em `data/` (fora do Git): `data/showroom.sqlite`, `data/config.json` e, em desenvolvimento, o segredo de sessão gerado automaticamente.

### Produção

```bash
npm run build
SESSAO_SEGREDO="um-valor-aleatorio-com-32-ou-mais-caracteres" npm start
```

- `SESSAO_SEGREDO` é **obrigatório** em produção (gere com `openssl rand -base64 48`).
- Rode **um único processo Node** (VM ou container). A troca de banco em tempo de execução e o limite de tentativas de login vivem na memória do processo. Plataformas serverless não são suportadas.
- Use HTTPS no proxy reverso (nginx, Caddy, load balancer) e configure lá o `Strict-Transport-Security`. Se o proxy repassar o IP do cliente, envie `X-Forwarded-For`, que é usado no limite de tentativas de login.

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `SESSAO_SEGREDO` | Assina o cookie de sessão. Mínimo de 32 caracteres. Obrigatória em produção. |
| `SQLITE_CAMINHO` | Caminho do arquivo SQLite (padrão `data/showroom.sqlite`). |
| `POSTGRES_URL` | Usa PostgreSQL para os dados, ex.: `postgres://usuario:senha@host:5432/showroom`. |
| `MONGODB_URL` / `MONGODB_BANCO` | Usa MongoDB (GridFS) para o conteúdo dos arquivos. |
| `SHOWROOM_CONFIG` | Caminho alternativo do `config.json` (padrão `data/config.json`). |

As variáveis têm **prioridade** sobre o que foi salvo pela tela de Configurações; a tela avisa quando alguma está ativa.

## Trocando para PostgreSQL e/ou MongoDB

Em **Configurações** (somente administradores):

1. Escolha **PostgreSQL** para os dados e/ou **MongoDB (GridFS)** para os arquivos e preencha a URL.
2. Clique em **Testar conexão**.
3. Clique em **Salvar e aplicar**.

O que acontece:

- **Destino vazio**: todos os usuários, arquivos, versões, permissões e registros de auditoria são **copiados com os mesmos ids**, e ninguém precisa entrar de novo.
- **Destino com dados**: a aplicação apenas passa a usá-lo, sem copiar nada.
- **Só o armazenamento mudou**: o conteúdo de cada versão é copiado para o novo local.
- As tabelas são criadas automaticamente. **Nada é apagado da origem**, então a troca pode ser revertida.

Senhas de conexão nunca são exibidas: ficam mascaradas na tela e nas mensagens de erro. O `data/config.json` é gravado com permissão `600`.

## Segurança do HTML enviado

O HTML de terceiros é **código não confiável**. Ele é exibido pelo componente `VisualizadorHtml` em um `<iframe sandbox>` e servido pela rota `/api/arquivos/[id]/conteudo` com `Content-Security-Policy: sandbox allow-scripts …` **sem `allow-same-origin`**. Os scripts do arquivo funcionam, mas rodam em uma origem isolada, sem acesso ao cookie de sessão, à galeria ou às APIs. Esse isolamento é verificado no teste E2E.

As páginas da aplicação usam CSP com **nonce por requisição**, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`. O login bloqueia após **5 tentativas erradas por e-mail + IP em 15 minutos**.

**Limitação:** apenas HTML autocontido. Imagens e CSS referenciados por caminho relativo (`./img.png`) não são enviados junto.

## Estrutura do código

Camadas simples, cada uma chamando só a de baixo:

```
src/
  app/            VIEW: páginas e rotas (Next.js App Router)
  actions/        CONTROLLER: server actions; leem o formulário e chamam o service
  services/       REGRAS DE NEGÓCIO e permissões (único lugar que decide quem pode o quê)
  repositories/   Acesso a dados (Kysely, SQL portátil SQLite/PostgreSQL)
  storage/        Conteúdo dos arquivos: banco (tabela conteudos) ou MongoDB/GridFS
  components/     Componentes React (ui/, arquivos/, usuarios/, configuracao/)
  lib/            Infraestrutura: config, conexão, sessão, erros, segurança
  types/          Tipos compartilhados
  validations/    Esquemas Zod (mensagens em português)
  proxy.ts        Sessão otimista + cabeçalhos de segurança
```

`src/lib/servicos.ts` é o ponto único de composição: liga os services à conexão atual.

## Testes

```bash
npm run test:unit        # unitários (SQLite em memória), rápidos
npm run test:integracao  # PostgreSQL 17 e MongoDB reais, sem Docker (embedded-postgres + mongodb-memory-server)
npm test                 # os dois
npm run test:coverage    # cobertura (mínimo de 80%)
npm run test:e2e         # Playwright: jornada completa no build de produção
```

Na primeira execução, `test:integracao` baixa o binário do MongoDB e `test:e2e` exige `npx playwright install chromium`.

Os testes E2E usam um banco temporário em `.e2e/`, nunca o `data/`, e salvam capturas de tela (375 px e 1440 px) em `.e2e/capturas/`.

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Desenvolvimento |
| `npm run build` / `npm start` | Produção |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
