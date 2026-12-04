# IFome — Sistema de Gestão de Cantina

Aplicativo web para organizar o atendimento e a gestão da cantina do IFMA Campus Grajaú: o aluno consulta o cardápio, faz o pedido online e retira no horário escolhido; a cantina acompanha pedidos e estoque; a gestão consulta o histórico de vendas.

> Pediu, pegou, comeu.

**Professor:** Sigfran  
**Equipe:** Carlos Eduardo, João Gabriel, Kauã, Nícolas, Paulo Neto e Ricardo

> Este projeto é uma proposta construída a partir das necessidades relatadas pela cantina. As funcionalidades ainda serão validadas com o campus.

## Status do projeto

O fluxo do **aluno** está completo, do login à retirada: cardápio, carrinho, escolha da janela de retirada, pedido com código, acompanhamento, cancelamento e histórico. O **painel da cantina** também já funciona, com fila de pedidos em tempo real, entrega pelo código e controle de estoque. A **gestão** tem o cadastro de usuários, o **balcão** registra pedidos presenciais e o **painel da TV** chama os códigos.

### Implementado

- **Backend:** Express + TypeScript, MySQL (`mysql2`), validação com Zod, JWT, proteção das rotas por perfil e erros com `codigo` legível por máquina.
- **Aluno:** login, cardápio com busca e categorias, detalhe do produto, carrinho (com reconferência de estoque), escolha da janela, revisão e confirmação, tela do pedido com linha do tempo (atualiza sozinha), aviso de mudança de status, notificação do navegador quando fica pronto, cancelamento, "Meus pedidos", "Repetir pedido", banner de pedido ativo e perfil com tema claro/escuro.
- **Cantina:** fila do dia agrupada por status e janela (atualiza a cada 5 s), filtros e busca por código/aluno, avanço de status (Recebido → Em preparo → Pronto → Entregue), cancelamento com motivo, marcação de "não retirado", entrega pelo código (`A-042`) e tela de estoque com entradas, saídas, perdas, alertas de mínimo, valor parado e histórico de movimentações.
- **Cardápio:** a cantina adiciona, edita, retira e reativa itens em `/cantina/produtos` (retirar só desativa).
- **Balcão:** terminal em `/balcao` (perfil próprio) para o pedido presencial, com forma de pagamento; o pedido recebe código `B-001` e entra na fila da cantina.
- **Painel da TV:** tela pública em `/painel` com os códigos "Em preparo" e "Pronto — retire" (atualiza a cada 3 s, sem nomes).
- **Pedido:** criação em transação (vaga na janela, antecedência de 15 min, limite de 2 pedidos ativos, estoque e código `A-001`), cancelamento com devolução de estoque e avanço de status pela cantina.
- **Banco:** `schema.sql`, `seed.sql` com dados de teste e `docker-compose.yml`.
- **Testes:** Vitest no backend (regras de janela, pedido, perfis e schemas) e no frontend (formatadores, carrinho e componentes).

### Pendente

- **Cantina:** criar categorias novas e enviar foto de produto pela tela.
- **Gestão:** relatórios de vendas por produto, dia e horário, e configuração de janelas, limites e estoque mínimo.
- **Benefício:** consulta restrita ao almoço gratuito.
- **Regras automáticas:** passar a "Não retirado" o pedido pronto não retirado até 30 min após o fim da janela (hoje a cantina faz isso manualmente pela tela).
- **SUAP:** login institucional e consulta ao almoço gratuito dependem de autorização do IFMA.
- **Notificações:** o aviso do navegador é disparado quando o pedido fica pronto com a tela aberta; push em segundo plano ainda depende de service worker e autorização do campus.
- **Testes de integração** da API contra o banco e testes de ponta a ponta do fluxo.

## Problemas levantados

No levantamento inicial com a cantina, apareceram dois grupos de problemas:

- **Atendimento:** pedidos desorganizados e dificuldade para controlar a fila nos horários de maior movimento. No intervalo, todo mundo chega à cantina ao mesmo tempo e o aluno perde parte do intervalo esperando.
- **Gestão e informação:** dificuldade para acompanhar o estoque, identificar os períodos de maior venda e consultar o cardápio online.

Ainda não há dados medidos de tempo de espera, vendas ou perdas. Eles serão coletados no piloto.

## Proposta do sistema

Pedidos e gestão no mesmo ambiente. O IFome organiza o atendimento assim:

- o aluno vê o cardápio com preço, horário de venda e disponibilidade em tempo real;
- monta o pedido pelo celular e escolhe **quando retirar**, em horários de 15 em 15 minutos ao longo de todo o dia;
- cada horário aceita no máximo 30 pedidos, e o pedido precisa ser feito com pelo menos 15 minutos de antecedência;
- ao confirmar, o pedido recebe um **código** (ex.: `A-042`), que o aluno usa para acompanhar o preparo e retirar no balcão;
- o cliente escolhe a forma de pagamento: Pix na hora (hoje **simulado**) ou débito, crédito e dinheiro na retirada.

Do lado da cantina, a equipe recebe os pedidos agrupados por janela, sabe quanto preparar e confirma a entrega pelo código. O atendimento presencial continua existindo e usa o mesmo sistema, com o mesmo formato de código.

### SUAP e almoço gratuito

A proposta prevê o login com a conta institucional (SUAP) e a consulta, só pelos responsáveis, ao direito ao almoço gratuito. São duas verificações diferentes e nenhuma das integrações existe ainda: dependem de viabilidade técnica, de autorização do IFMA e das regras do benefício definidas pelo campus. Enquanto isso, o sistema usa login com matrícula e senha e dados de exemplo (a tela de login já tem o visual do SUAP).

## Perfis de usuário

| Perfil | O que faz |
|---|---|
| Aluno | Vê o cardápio, faz pedidos, escolhe a janela de retirada e acompanha o status pelo código |
| Equipe da cantina | Vê a fila de pedidos, muda o status, confirma a entrega pelo código e registra o estoque |
| Balcão | Registra os pedidos presenciais; só acessa o terminal `/balcao` |
| Gestão | Consulta relatórios de vendas e perdas e configura as regras (janelas, limites, estoque mínimo) |
| Responsável pelo benefício | Consulta se um aluno tem direito ao almoço gratuito (informação visível só para esse perfil) |
| Painel de chamada (TV) | Tela pública, sem login, que mostra os códigos "Em preparo" e "Pronto — retire" |

## Regras de negócio

| Regra | Descrição |
|---|---|
| Horário de retirada | Janelas de 15 minutos das 7h às 21h (Manhã, Tarde e Noite), sem ligação com os intervalos. Cada uma tem um limite de pedidos (padrão: 30), para a cantina não receber mais do que consegue preparar. O número de vagas só aparece quando restam 5 ou menos; lotada não pode ser escolhida. |
| Antecedência | Pedidos online são aceitos até 15 minutos antes do início do horário (`SLOT_ADVANCE_MINUTES`). Horários fora do prazo nem aparecem para o aluno. |
| Pix | No app, mostra QR Code e código copia e cola **simulados**, válidos por 10 minutos (contagem na própria tela). |
| Código do pedido | Letra + hífen + 3 dígitos (`A-042`). A numeração reinicia todo dia. Pedidos online usam `A`; pedidos de balcão usam `B` (decisão provisória). |
| Status | Recebido → Em preparo → Pronto para retirada → Entregue. O aluno só cancela enquanto está Recebido; a cantina cancela antes da entrega, informando o motivo. |
| Não retirado | Pedido pronto e não retirado passa a Não retirado (hoje, mudança manual pela cantina). |
| Estoque | Ao confirmar o pedido, as unidades **saem do estoque** (com movimentação `VENDA`) e **voltam** se o pedido for cancelado. Com estoque zerado o produto vira Esgotado; com estoque igual ou abaixo do mínimo, mostra "Últimas N". |
| Produto sem contagem | Itens que não são medidos em unidades (ex.: cuscuz) têm `controla_estoque = false`: não baixam estoque e ficam Esgotado só quando a cantina marca. A marcação vale até a cantina desfazer. |
| Horário de venda | Um item só aparece no cardápio dentro do seu horário de venda (ex.: café da manhã até 9h30). |
| Pedidos ativos | Cada aluno pode ter no máximo 2 pedidos ativos (Recebido, Em preparo ou Pronto) no dia. |
| Preço e total | Sempre calculados no servidor, a partir do banco. O cliente só envia a janela e os itens (id e quantidade). |
| Privacidade | O painel da TV mostra apenas códigos, nunca nomes. A informação sobre o almoço gratuito só aparece para o responsável pelo benefício. |

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Linguagem | TypeScript (backend e frontend) |
| Banco de dados | MySQL 8, com tabelas e consultas SQL escritas à mão (sem ORM) |
| Backend | Node.js 20+, Express 4 |
| Acesso ao banco | `mysql2/promise`, consultas parametrizadas e transações |
| Validação | Zod |
| Autenticação | JWT (`jsonwebtoken`) e senha com hash (`bcrypt`) |
| Frontend | Next.js 15, React 19, TailwindCSS 4, SWR, Lucide |
| Testes | Vitest (backend e frontend) e Testing Library |

## Como rodar

### Pré-requisitos

- Node.js 20 ou mais novo
- Docker (ou um MySQL 8 instalado)

### Tudo pelo Docker (banco + backend + frontend)

```bash
docker compose up -d --build
```

Abre o app em http://localhost:3000 (API em http://localhost:3333/api). O compose da raiz só inclui os três composes separados, que também podem subir um a um, nesta ordem:

```bash
docker compose -f database/docker-compose.yml up -d            # MySQL (porta 3306)
docker compose -f backend/docker-compose.yml up -d --build     # API Express (porta 3333)
docker compose -f frontend/docker-compose.yml up -d --build    # Next.js (porta 3000)
```

Os três usam a rede `ifome-net`; o backend acha o banco em `ifome-mysql` e o frontend acha o backend em `ifome-backend`. O backend lê `JWT_SECRET` (e as credenciais do banco) do `backend/.env`, se existir. Portas do host configuráveis com `MYSQL_PORT`, `BACKEND_PORT` e `FRONTEND_PORT`. Use um modo ou o outro: os nomes dos containers são fixos, então derrube um (`docker compose down`) antes de subir pelo outro.

### 1. Banco de dados (só o MySQL, para rodar backend e frontend com `npm run dev`)

```bash
docker compose -f database/docker-compose.yml up -d
```

Na primeira subida, o MySQL cria o banco e carrega `database/schema.sql` e `database/seed.sql` sozinho. Se a porta 3306 já estiver ocupada, use outra porta:

```bash
MYSQL_PORT=3307 docker compose -f database/docker-compose.yml up -d
```

e ajuste `DB_PORT=3307` no `backend/.env`. Para recomeçar do zero (apaga os dados de teste):

```bash
docker compose -f database/docker-compose.yml down -v
docker compose -f database/docker-compose.yml up -d
```

> Não use `--remove-orphans`: ele apaga containers de outros projetos que compartilhem o nome do projeto do Compose.

Sem Docker, rode os scripts em um MySQL instalado (o `seed.sql` já define o UTF-8 da conexão):

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Backend (http://localhost:3333/api)

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Variáveis do `backend/.env`:

```env
PORT=3333
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=ifome
JWT_SECRET=troque-este-valor
# Opcional: minutos de antecedência para pedir (padrão 15).
# SLOT_ADVANCE_MINUTES=15
```

O servidor usa o fuso `America/Sao_Paulo` (as janelas são horários de relógio do campus).

### 3. Frontend (http://localhost:3000)

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

O navegador chama `/api/...` no próprio Next, que repassa ao backend (`BACKEND_URL`, padrão `http://localhost:3333`). Assim não há CORS.

### Usuários de teste

Criados pelo `seed.sql`. A senha de todos é `123456`.

| Perfil | Matrícula | Nome |
|---|---|---|
| Aluno | `20251INF0123` | Ana Beatriz Sousa |
| Cantina | `cantina` | Equipe da Cantina |
| Gestão | `gestao` | Gestão do Campus |
| Balcão | `balcao` | Atendimento no Balcão |

Banco criado antes do perfil de balcão não ganha o usuário sozinho: recrie o volume (`docker compose down -v && docker compose up -d --build`, apaga os dados de teste).

**Importante:** um banco antigo também não tem as colunas de produto sem contagem, e o backend não funciona sem elas. Recrie o volume como acima ou rode a migração (não apaga dados):

```bash
docker exec -i ifome-mysql mysql -uroot -proot < database/migrations/001-produto-sem-quantidade.sql
docker exec -i ifome-mysql mysql -uroot -proot < database/migrations/002-horarios-de-15-em-15.sql
```

A segunda cria os horários de 15 em 15 minutos e desativa os antigos.

Entre com `cantina` para abrir a fila em `/cantina` (ou `/cantina/estoque` para o estoque). A tela do aluno atualiza sozinha a cada 8 segundos e, na fila da cantina, a cada 5 segundos.

Se preferir testar pela API:

```bash
# 1) pegar o token
curl -s -X POST localhost:3333/api/auth/login -H 'Content-Type: application/json' \
  -d '{"matricula":"cantina","senha":"123456"}'

# 2) avançar o pedido 1 para "Em preparo" (depois PRONTO, ENTREGUE)
curl -s -X PATCH localhost:3333/api/pedidos/1/status \
  -H "Authorization: Bearer <token>" -H 'Content-Type: application/json' \
  -d '{"status":"EM_PREPARO"}'
```

### Testes

```bash
cd backend && npm test      # regras de janela, pedido, perfis e schemas
cd frontend && npm test     # formatadores, carrinho e componentes
```

## Estrutura de pastas

```text
ifome/
├── docker-compose.yml           sobe tudo (inclui os três composes abaixo)
├── database/
│   ├── docker-compose.yml       MySQL 8
│   ├── schema.sql               tabelas
│   └── seed.sql                 perfis, usuários, categorias, produtos e janelas de exemplo
├── backend/
│   ├── Dockerfile, docker-compose.yml
│   ├── src/
│   │   ├── app.ts, server.ts    configuração do Express e inicialização
│   │   ├── routes/              rotas da API
│   │   ├── controllers/         recebem a requisição e devolvem JSON
│   │   ├── models/              consultas SQL, transações e regras (slotRules, orderRules)
│   │   ├── schemas/             validação Zod de entrada
│   │   ├── middlewares/         auth (JWT), requireRole, validate e erros
│   │   └── lib/                 conexão com o banco e AppError
│   └── tests/
├── frontend/
│   ├── Dockerfile, docker-compose.yml
│   ├── src/
│   │   ├── app/                 telas (login, (app)/(tabs)/cardapio|pedidos|perfil, produto, carrinho, horario, revisao)
│   │   ├── components/          Button, Card, Alert, badges, QuantityStepper, BottomNav…
│   │   └── lib/                 api, auth, cart, formatadores, tipos
│   └── tests/
└── docs/prototipos/             imagens das telas do protótipo
```

## Banco de dados

O `database/schema.sql` é a referência. Tabelas: `perfil`, `usuario`, `categoria`, `produto`, `janela_retirada`, `pedido`, `item_pedido`, `movimentacao_estoque`, `historico_status_pedido`, `responsavel_beneficio` e `beneficio_aluno`.

Todas as consultas usam parâmetros (`?`), o que evita SQL injection. A criação e o cancelamento de pedidos rodam em transação, com as linhas do aluno, da janela e dos produtos travadas (`FOR UPDATE`): dois alunos não pegam a última vaga nem a última unidade.

## Rotas da API

Todas começam em `/api`. Erros vêm como `{ "erro": "...", "codigo": "..." }`; o `codigo` (ex.: `JANELA_LOTADA`, `ESTOQUE_INSUFICIENTE`, `LIMITE_PEDIDOS_ATIVOS`) é o que o frontend usa para decidir o que mostrar.

| Método | Rota | Quem usa | O que faz |
|---|---|---|---|
| GET | `/health` | Todos | Healthcheck |
| POST | `/auth/login` | Todos | Entra com matrícula e senha; devolve token e usuário |
| GET | `/auth/me` | Logado | Dados do usuário logado |
| GET | `/produtos` | Público | Cardápio do momento (ativos e dentro do horário), filtro `?categoriaId=` |
| GET | `/produtos/:id` | Logado | Detalhe do produto |
| GET | `/produtos/admin` | Cantina, Gestão | Todos os produtos |
| POST, PUT, PATCH, DELETE | `/produtos[/:id]` | Cantina, Gestão | Cadastra, atualiza e desativa produtos |
| GET | `/janelas?data=AAAA-MM-DD` | Logado | Janelas do dia com vagas, estado e se podem ser escolhidas |
| POST | `/pedidos` | Aluno | Cria o pedido (`id_janela` e `itens`) e devolve o código |
| GET | `/pedidos/meus` | Aluno | Histórico; `?ativo=true` só os de hoje em andamento |
| GET | `/pedidos` | Cantina, Gestão | Fila do dia com cliente e itens; aceita `?data=AAAA-MM-DD` e `?status=` |
| GET | `/pedidos/:id` | Logado | Detalhe com itens e linha do tempo (o aluno só vê os próprios) |
| PATCH | `/pedidos/entregar` | Cantina | Entrega pelo código do dia (ex.: `A-042`); o pedido precisa estar Pronto |
| PATCH | `/pedidos/:id/cancelar` | Aluno, Cantina | Cancela e devolve o estoque (aluno: só se Recebido; cantina: com `motivo`) |
| POST | `/pedidos/balcao` | Balcão | Pedido presencial (`itens` e `forma_pagamento`); devolve o código `B-…` |
| PATCH | `/pedidos/:id/status` | Cantina | Avança o status (Em preparo → Pronto → Entregue ou Não retirado) |
| GET | `/categorias` | Cantina, Gestão | Categorias ativas (formulário de produto) |
| GET | `/painel` | Público | Só os códigos de hoje em preparo e prontos (painel da TV) |
| GET | `/estoque` | Cantina, Gestão | Produtos, histórico de movimentações e total do dia; aceita `?limite=` |
| POST | `/estoque/movimentacoes` | Cantina | Registra entrada, saída ou perda (`PERDA` exige `motivo`) e devolve o saldo |

## Telas do aluno

| Tela | Rota |
|---|---|
| Login | `/login` |
| Cardápio | `/cardapio` |
| Detalhe do produto | `/produto/:id` |
| Carrinho | `/carrinho` |
| Escolher horário | `/horario` |
| Revisar e confirmar | `/revisao` |
| Acompanhamento do pedido | `/pedidos/:id` |
| Meus pedidos | `/pedidos` |
| Perfil | `/perfil` |

## Telas da cantina

| Tela | Rota |
|---|---|
| Fila de pedidos (com entrega por código) | `/cantina` |
| Estoque (entradas, saídas, perdas e histórico) | `/cantina/estoque` |

## Decisões e limites

- O login usa matrícula e senha com usuários de exemplo; o botão "Entrar com SUAP" é só o visual do protótipo.
- O token JWT (8 h) fica no `localStorage` e vai no cabeçalho `Authorization: Bearer`. Uma alternativa mais segura seria cookie `httpOnly`.
- O Pix é uma **simulação**: o QR Code não cobra nada e o pedido é marcado como pago só porque a pessoa confirmou. Cobrança real depende de um provedor de pagamento que confirme o recebimento no servidor.
- O estoque é controlado por produto e baixa ao confirmar o pedido. O controle por ingredientes ainda precisa ser definido com a cantina.
- "Balcão 2 · Cantina" (local de retirada) e o horário de funcionamento (7h às 21h) são constantes no frontend (`src/lib/config.ts`).
- Preferências do perfil (tema e notificações) ficam no navegador.
- Ainda falta definir com o IFMA quem administra os acessos dos perfis e a regra da letra do código do balcão.

## Protótipos

Protótipo no Figma: https://www.figma.com/design/6u097k9q7Z71OI1Pd6Kexl/IFome---Prot%C3%B3tipo

As imagens das telas (9 telas e seus estados) estão em `docs/prototipos/`.

## Integrantes

| Integrante | GitHub | Responsabilidade inicial |
|---|---|---|
| João Gabriel Castro Silva | [JoaoGabriel04](https://github.com/JoaoGabriel04) | Backend: base, banco e autenticação |
| Ricardo Alves Silva | [RicardoAlSi](https://github.com/RicardoAlSi) | Backend: pedidos/model/controller/rotas |
| Carlos Eduardo Santos Reis | [carloseduardosantosreis12-glitch](https://github.com/carloseduardosantosreis12-glitch) | Backend: cardápio e horários/janelas |
| Kauã de Oliveira Sousa | [fvsousa150-sudo](https://github.com/fvsousa150-sudo) | Frontend: layout base e login |
| Paulo Alves dos Reis Neto | [Paulo-Neto1](https://github.com/Paulo-Neto1) | Frontend: cardápio, detalhe e carrinho |
| Nicolas Lima de Araújo | [Nykolas007](https://github.com/Nykolas007) | Frontend: horário, revisão, acompanhamento, pedidos e perfil |
