# IFome — Sistema de Gestão de Cantina

Aplicativo web para organizar o atendimento e a gestão da cantina do IFMA Campus Grajaú: o aluno consulta o cardápio, faz o pedido online e retira no horário escolhido; a cantina acompanha pedidos e estoque; a gestão consulta o histórico de vendas.

> Pediu, pegou, comeu.

**Professor:** Sigfran  
**Equipe:** Carlos Eduardo, João Gabriel, Kauã, Nícolas, Paulo Neto e Ricardo

> Este projeto é uma proposta construída a partir das necessidades relatadas pela cantina. As funcionalidades ainda serão validadas com o campus.

## Status do projeto

O repositório está em desenvolvimento. Hoje existem a base do backend em Node/Express + TypeScript, parte do modelo de produto/cardápio, schemas Zod, autenticação inicial e estrutura de rotas da API. Frontend, regras completas de pedidos/janelas e infraestrutura de banco ainda não estão concluídos.

### Implementado

- **Backend base**: pp.ts, server.ts, conexão MySQL (mysql2), tratamento de erro, rota GET /api/health.
- **Validação**: schemas Zod em ackend/src/schemas/ e middleware alidate.
- **Autenticação inicial**:
  - POST /api/auth/login — login por matrícula/senha, validação com bcrypt e retorno de JWT.
  - GET /api/auth/me — retorna usuário autenticado via Bearer token.
- **Produtos/cardápio**:
  - GET /api/produtos — cardápio público (filtro por horário/ativo no model).
  - GET /api/produtos/admin — listagem administrativa.
  - GET /api/produtos/:id — detalhe.
  - POST /api/produtos — cadastro.
  - PUT /api/produtos/:id e PATCH /api/produtos/:id — atualização.
  - DELETE /api/produtos/:id — soft delete (tivo = FALSE).
- **Stubs de rota (501)**: janelas e pedidos já possuem rotas/validação de entrada, mas retornam inda não implementado.

### Em falta / pendente

- **Infra de banco**: docker-compose.yml, database/seed.sql, dados de teste e alinhamento final entre README/schema/código.
- **Autorização/RBAC**: proteger rotas por perfil (ALUNO, CANTINA, GESTÃO, BENEFÍCIO).
- **Janelas de retirada**: model/controller/regras para GET /api/janelas?data=..., vagas, limite por janela e antecedência de 30 min.
- **Pedidos**: criação, código A-042, histórico, detalhe, cancelamento, transição de status, pedido de balcão, transações de estoque/vagas, limite de 2 pedidos ativos, não retirado.
- **Estoque/cantina/gestão**: movimentações, avisos de estoque baixo, relatórios, configurações.
- **Benefício/painel TV**: consulta restrita ao benefício e painel público de chamada.
- **Frontend**: telas, componentes, integração com API, auth/carrinho/estado.
- **Testes**: há ackend/tests/schemas.test.ts; faltam testes de regras de negócio (slotRules, orderRules), integração da API e frontend.

## Problemas levantados

No levantamento inicial com a cantina, apareceram dois grupos de problemas:

- **Atendimento:** pedidos desorganizados e dificuldade para controlar a fila nos horários de maior movimento. No intervalo, todo mundo chega à cantina ao mesmo tempo e o aluno perde parte do intervalo esperando.
- **Gestão e informação:** dificuldade para acompanhar o estoque, identificar os períodos de maior venda e consultar o cardápio online.

Ainda não há dados medidos de tempo de espera, vendas ou perdas. Eles serão coletados no piloto.

## Proposta do sistema

Pedidos e gestão no mesmo ambiente. O IFome organiza o atendimento assim:

- o aluno vê o cardápio com preço, horário de venda e disponibilidade em tempo real;
- monta o pedido pelo celular e escolhe uma **janela de retirada** de 15 minutos;
- cada janela aceita no máximo 30 pedidos, e o pedido precisa ser feito com pelo menos 30 minutos de antecedência;
- ao confirmar, o pedido recebe um **código** (ex.: A-042), que o aluno usa para acompanhar o preparo e retirar no balcão;
- o pagamento continua no balcão, na retirada.

Do lado da cantina, a equipe recebe os pedidos agrupados por janela, sabe quanto preparar e confirma a entrega pelo código. O atendimento presencial continua existindo e usa o mesmo sistema, com o mesmo formato de código.

## Perfis de usuário

| Perfil | O que faz |
|---|---|
| Aluno | Vê o cardápio, faz pedidos, escolhe a janela de retirada e acompanha o status pelo código |
| Equipe da cantina | Vê a fila de pedidos, muda o status, confirma a entrega pelo código e registra pedidos presenciais e o estoque |
| Gestão | Consulta relatórios de vendas e perdas e configura as regras (janelas, limites, estoque mínimo) |
| Responsável pelo benefício | Consulta se um aluno tem direito ao almoço gratuito (informação visível só para esse perfil) |
| Painel de chamada (TV) | Tela pública, sem login, que mostra os códigos "Em preparo" e "Pronto — retire" |

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Linguagem | TypeScript (backend e frontend) |
| Banco de dados | MySQL 8, com tabelas e consultas SQL |
| Backend | Node.js 20, Express 4 |
| Acesso ao banco | mysql2/promise |
| Validação | Zod |
| Autenticação | JWT (jsonwebtoken) e senha com hash (crypt) |
| Frontend | Next.js 15, React 19, TailwindCSS 4 |
| Testes | Vitest |

## Estrutura atual

`	ext
ifome/
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── controllers/
│   │   │   ├── notImplementedController.ts
│   │   │   ├── productController.ts
│   │   │   └── usuarioController.ts
│   │   ├── lib/
│   │   │   ├── db.ts
│   │   │   └── http.ts
│   │   ├── middlewares/
│   │   │   ├── auth.ts
│   │   │   ├── errorHandler.ts
│   │   │   └── validate.ts
│   │   ├── models/
│   │   │   ├── productAvailability.ts
│   │   │   ├── productModel.ts
│   │   │   └── usuarioModel.ts
│   │   ├── routes/
│   │   │   ├── authRoutes.ts
│   │   │   ├── index.ts
│   │   │   ├── orderRoutes.ts
│   │   │   ├── productRoutes.ts
│   │   │   └── slotRoutes.ts
│   │   └── schemas/
│   └── tests/
├── database/
│   └── schema.sql
├── docs/
│   └── prototipos/
└── frontend/
    └── src/app/   # scaffold inicial
`

## Banco de dados

O script atual está em database/schema.sql. Ele define tabelas como perfil, usuario, categoria, produto, janela_retirada, pedido, item_pedido, movimentacao_estoque, historico_status_pedido, 
esponsavel_beneficio e eneficio_aluno.

> Observação: o README anterior descrevia nomes de tabelas simplificados; o schema atual é a referência de implementação. Ainda falta publicar database/seed.sql e alinhar completamente documentação, regras de negócio e código.

## Rotas da API

### Implementadas

| Método | Rota | Status | Descrição |
|---|---|---|---|
| GET | /api/health | OK | Healthcheck da API |
| POST | /api/auth/login | OK | Login com matrícula e senha; retorna JWT e usuário |
| GET | /api/auth/me | OK | Dados do usuário autenticado (Bearer token) |
| GET | /api/produtos | OK | Cardápio público, com filtro opcional ?categoriaId= |
| GET | /api/produtos/admin | OK | Listagem administrativa de produtos |
| GET | /api/produtos/:id | OK | Detalhe do produto |
| POST | /api/produtos | OK | Cadastra produto |
| PUT | /api/produtos/:id | OK | Atualiza produto completo |
| PATCH | /api/produtos/:id | OK | Atualiza campos do produto |
| DELETE | /api/produtos/:id | OK | Desativa produto (soft delete) |

### Planejadas / stub (501)

| Método | Rota | Descrição planejada |
|---|---|---|
| GET | /api/janelas?data=AAAA-MM-DD | Janelas do dia com vagas restantes |
| POST | /api/pedidos | Cria pedido e devolve código |
| GET | /api/pedidos/meus | Histórico do aluno |
| GET | /api/pedidos/:id | Status/detalhe do pedido |
| PATCH | /api/pedidos/:id/cancelar | Cancela pedido Recebido |
| PATCH | /api/pedidos/:id/status | Avança status do pedido (cantina) |

## Como rodar

### Pré-requisitos

- Node.js 20+
- MySQL 8

### 1. Banco de dados

Crie o banco e aplique o schema atual:

`ash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ifome CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p ifome < database/schema.sql
`

> Ainda não há docker-compose.yml nem database/seed.sql neste repositório. O seed e os usuários de teste precisam ser adicionados.

### 2. Backend

`ash
cd backend
cp .env.example .env
npm install
npm run dev
`

API padrão: http://localhost:3333/api

Variáveis de ambiente (ackend/.env.example):

`env
PORT=3333
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=ifome
JWT_SECRET=troque-este-valor
`

### 3. Frontend

O frontend ainda está em scaffold inicial.

`ash
cd frontend
npm install
npm run dev
`

## Testes

`ash
cd backend
npm test
`

Atualmente existe cobertura inicial para schemas Zod. As regras de janela, pedido, concorrência e integração da API ainda precisam ser implementadas/testadas.

## Protótipos

Protótipo no Figma: https://www.figma.com/design/6u097k9q7Z71OI1Pd6Kexl/IFome---Prot%C3%B3tipo

As imagens das telas estão em docs/prototipos/.

## Integrantes

| Integrante | GitHub | Responsabilidade inicial |
|---|---|---|
| João Gabriel Castro Silva | [JoaoGabriel04](https://github.com/JoaoGabriel04) | Backend: base, banco e autenticação |
| Ricardo Alves Silva | [RicardoAlSi](https://github.com/RicardoAlSi) | Backend: pedidos/model/controller/rotas |
| Carlos Eduardo Santos Reis | [carloseduardosantosreis12-glitch](https://github.com/carloseduardosantosreis12-glitch) | Backend: cardápio e horários/janelas |
| Kauã de Oliveira Sousa | [fvsousa150-sudo](https://github.com/fvsousa150-sudo) | Frontend: layout base e login |
| Paulo Alves dos Reis Neto | [Paulo-Neto1](https://github.com/Paulo-Neto1) | Frontend: cardápio, detalhe e carrinho |
| Nicolas Lima de Araújo | [Nykolas007](https://github.com/Nykolas007) | Frontend: horário, revisão, acompanhamento, pedidos e perfil |
