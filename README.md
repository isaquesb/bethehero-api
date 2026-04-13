# bethehero-api

## Visão Geral

**bethehero-api** é o back-end da plataforma *Be The Hero* — um sistema que permite ONGs cadastrarem casos que precisam de ajuda financeira e que voluntários encontrem e apoiem essas causas pelo app mobile. Esta API é consumida tanto pela interface web quanto pelo aplicativo mobile, expondo 9 endpoints RESTful documentados abaixo.

A versão atual é uma refatoração completa da versão original (Express 4 + Knex + SQLite), migrada para Fastify 5 + Drizzle ORM + PostgreSQL em abril/2026. O contrato HTTP foi preservado 1:1 — nenhuma mudança de rota, shape de resposta ou status code — garantindo compatibilidade total com os clientes existentes.

---

## Stack

| Componente      | Tecnologia                        | Versão    |
|-----------------|-----------------------------------|-----------|
| Runtime         | Node.js LTS                       | 20+       |
| Servidor HTTP   | Fastify                           | ^5.8.4    |
| ORM             | Drizzle ORM                       | ^0.45.2   |
| Driver de banco | postgres-js                       | ^3.4.9    |
| Banco de dados  | PostgreSQL (Docker)               | 16-alpine |
| Validação       | Zod                               | ^4.3.6    |
| Type provider   | fastify-type-provider-zod         | ^6.1.0    |
| Testes          | Vitest + @vitest/coverage-v8      | ^4.1.4    |
| Linguagem       | TypeScript                        | ^5.9.3    |
| Hotreload dev   | tsx watch                         | ^4.21.0   |

---

## Arquitetura

### Ciclo de vida de uma requisição

```
HTTP Request
   ↓
Fastify (src/app.ts)
  — setValidatorCompiler / setSerializerCompiler (Zod type provider)
  — corsPlugin (@fastify/cors, origem aberta)
  — errorHandlerPlugin (setErrorHandler — mapeia erros para shapes legados)
   ↓
Route plugin (src/routes/<domínio>.ts)
  — valida body / query / params via Zod schema inline
  — lê header Authorization quando necessário
   ↓
Service function (src/services/<domínio>.service.ts)
  — executa queries Drizzle tipadas
  — lança BadRequestError / NotFoundError / UnauthorizedError quando necessário
   ↓
Drizzle ORM + postgres-js (src/db/index.ts)
  — queries tipadas contra PostgreSQL 16
   ↓
Response JSON
  — X-Total-Count header (rotas paginadas)
  — status 200 / 204 / 400 / 401 / 404 / 500
```

### Layout de diretórios

```
src/
├── server.ts              # entrada — buildApp() + app.listen()
├── app.ts                 # factory Fastify: plugins + rotas
├── env.ts                 # validação de env vars via Zod
├── db/
│   ├── index.ts           # cliente Drizzle (singleton)
│   └── schema.ts          # bth_ong + bth_incident
├── plugins/
│   ├── cors.ts            # @fastify/cors aberto (fastify-plugin wrapper)
│   └── error-handler.ts   # setErrorHandler — Zod 400, HttpError, genérico 500
├── errors/
│   └── http-errors.ts     # BadRequestError / UnauthorizedError / NotFoundError
├── routes/
│   ├── auth.ts            # POST /auth/login, GET /auth/user
│   ├── ongs.ts            # GET /ongs, POST /ongs, GET /ongs/:id/incidents
│   ├── incidents.ts       # GET /incidents, POST /incidents, DELETE /incidents/:id
│   ├── profile.ts         # GET /profile/incidents
│   └── _helpers.ts        # readAuthOngId() — lê e valida header Authorization
├── services/
│   ├── auth.service.ts    # loginByEmail, getOngForAuth
│   ├── ong.service.ts     # createOng, listOngs, getOngIncidents
│   ├── incident.service.ts # listIncidents, listIncidentsForOng, createIncident, deleteIncident
│   └── profile.service.ts # listProfileIncidents
└── utils/
    └── generate-id.ts     # nanoid de 8 chars (hex uppercase)

drizzle/                   # migrations SQL geradas pelo drizzle-kit (versionadas no git)
tests/
├── contract/              # snapshots dos 9 endpoints (fixtures JSON + specs)
│   └── fixtures/          # ongs.json, auth.json, incidents.json, profile.json
├── integration/           # casos de erro, paginação e autenticação via app.inject()
├── unit/                  # services, error handler, generate-id
├── helpers/factories.ts   # funções de criação de dados para testes
└── setup/global-setup.ts  # migrate DB de teste antes da suíte
```

---

## Setup Local

### Pré-requisitos

- Node.js 20 ou superior (`node --version`)
- Docker e Docker Compose (`docker --version`)

### Passos

1. **Clone e acesse o diretório:**
   ```bash
   cd bethehero-api
   ```

2. **Configure as variáveis de ambiente** (opcional — os valores padrão já funcionam para dev local):
   ```bash
   cp .env.example .env
   ```

3. **Suba os bancos PostgreSQL** (dev na porta 5432, test na porta 5433):
   ```bash
   docker compose up -d
   ```

4. **Instale as dependências:**
   ```bash
   npm install
   ```

5. **Execute as migrations no banco de desenvolvimento:**
   ```bash
   npm run db:migrate
   ```

6. **Inicie o servidor em modo de desenvolvimento:**
   ```bash
   npm run dev
   ```

O servidor estará disponível em **http://localhost:3333**.

---

## Variáveis de Ambiente

| Variável       | Obrigatória | Padrão                                               | Descrição                          |
|----------------|-------------|------------------------------------------------------|------------------------------------|
| `DATABASE_URL` | sim         | `postgresql://bethehero:bethehero@localhost:5432/bethehero` | Connection string PostgreSQL |
| `PORT`         | não         | `3333`                                               | Porta em que o servidor escuta     |
| `HOST`         | não         | `0.0.0.0`                                            | Endereço de bind do servidor       |
| `NODE_ENV`     | não         | `development`                                        | `development` / `test` / `production` |

> **Nota:** O arquivo `.env.test` é carregado automaticamente pelo Vitest antes de executar os testes (aponta para o banco `bethehero_test` na porta 5433). Nunca commite `.env` — ele está no `.gitignore`.

> **⚠ Segurança:** Nunca commite o arquivo `.env` em repositórios git. Ele contém credenciais de banco de dados. Use `.env.example` como referência e crie seu próprio `.env` localmente. Se você suspeitar que `.env` foi commitado acidentalmente, verifique com `git ls-files .env` e remova com `git rm --cached .env` imediatamente.

---

## Comandos

| Comando                   | Descrição                                                      |
|---------------------------|----------------------------------------------------------------|
| `npm run dev`             | Inicia o servidor com hot reload via `tsx watch`               |
| `npm run build`           | Type-check completo (`tsc --noEmit`) sem gerar arquivos        |
| `npm test`                | Executa a suíte completa de testes                             |
| `npm run test:coverage`   | Executa testes com relatório de cobertura (thresholds: lines ≥90%, branches ≥80%) |
| `npm run db:generate`     | Gera arquivos de migration SQL a partir do schema Drizzle      |
| `npm run db:migrate`      | Aplica as migrations pendentes ao banco configurado            |
| `npm run db:studio`       | Abre o Drizzle Studio (UI visual para explorar o banco)        |
| `docker compose up -d`    | Sobe PostgreSQL dev (5432) e test (5433) em background         |
| `docker compose down -v`  | Para os containers e apaga os volumes de dados                 |

---

## Contrato HTTP

Todos os endpoints abaixo preservam 1:1 o contrato da versão original (Express + Knex). Clientes web e mobile consomem esta API sem nenhuma mudança.

---

### POST /ongs

Cadastra uma nova ONG.

**Autenticação:** nenhuma

**Request body:**

```json
{
  "name": "Nome da ONG",
  "email": "contato@ong.org",
  "cellphone": "11999998888",
  "city": "São Paulo",
  "uf": "SP"
}
```

| Campo       | Tipo   | Obrigatório |
|-------------|--------|-------------|
| `name`      | string | sim         |
| `email`     | string (email válido) | sim |
| `cellphone` | string | sim         |
| `city`      | string | sim         |
| `uf`        | string (2 chars) | sim |

**Response 200:**

```json
{ "id": "A3F8B2C1" }
```

O `id` é uma string hexadecimal de 8 caracteres maiúsculos.

**Erros:**

| Status | Body                                                                       |
|--------|----------------------------------------------------------------------------|
| 400    | `{ "statusCode": 400, "error": "Bad Request", "message": "...", "issues": [...] }` |

---

### GET /ongs

Lista todas as ONGs paginadas.

**Autenticação:** nenhuma

**Query params:**

| Parâmetro | Tipo    | Padrão | Descrição     |
|-----------|---------|--------|---------------|
| `page`    | integer | 1      | Página (1-based, 10 itens por página) |

**Response 200:**

```json
[
  {
    "id": "A3F8B2C1",
    "name": "Nome da ONG",
    "email": "contato@ong.org",
    "cellphone": "11999998888",
    "city": "São Paulo",
    "uf": "SP",
    "created_at": "2026-04-13T12:00:00.000Z"
  }
]
```

**Headers de resposta:**

| Header          | Descrição                              |
|-----------------|----------------------------------------|
| `X-Total-Count` | Total de ONGs cadastradas (string numérica) |

**Erros:** nenhum esperado além de 500 inesperado.

---

### GET /ongs/:ong_id/incidents

Lista os casos (incidents) de uma ONG específica, paginados.

**Autenticação:** nenhuma

**Path params:**

| Parâmetro | Tipo   | Descrição      |
|-----------|--------|----------------|
| `ong_id`  | string | ID da ONG      |

**Query params:**

| Parâmetro | Tipo    | Padrão | Descrição     |
|-----------|---------|--------|---------------|
| `page`    | integer | 1      | Página (1-based) |

**Response 200:**

Mesmo shape de `GET /incidents` (ver abaixo) — array de casos com ONG aninhada.

**Headers de resposta:**

| Header          | Descrição                                      |
|-----------------|------------------------------------------------|
| `X-Total-Count` | Total de casos da ONG (string numérica)        |

---

### POST /auth/login

Autentica uma ONG pelo e-mail e retorna o perfil.

**Autenticação:** nenhuma

**Request body:**

```json
{ "email": "contato@ong.org" }
```

**Response 200:**

```json
{
  "id": "A3F8B2C1",
  "name": "Nome da ONG",
  "email": "contato@ong.org",
  "cellphone": "11999998888",
  "city": "São Paulo",
  "uf": "SP",
  "created_at": "2026-04-13T12:00:00.000Z"
}
```

O campo `updated_at` nunca é exposto nesta rota.

**Erros:**

| Status | Body                           | Quando                         |
|--------|--------------------------------|--------------------------------|
| 400    | `{ "error": "Empty email" }`   | E-mail ausente ou string vazia |
| 404    | `{ "error": "User not found" }`| Nenhuma ONG com esse e-mail    |

---

### GET /auth/user

Retorna o perfil da ONG autenticada pelo header `Authorization`.

**Autenticação:** header `Authorization` com o `ong_id` bruto (sem prefixo Bearer)

```
Authorization: A3F8B2C1
```

**Response 200:**

```json
{
  "id": "A3F8B2C1",
  "name": "Nome da ONG",
  "email": "contato@ong.org",
  "cellphone": "11999998888",
  "city": "São Paulo",
  "uf": "SP",
  "created_at": "2026-04-13T12:00:00.000Z"
}
```

O campo `updated_at` nunca é exposto nesta rota.

**Erros:**

| Status | Body                                | Quando                           |
|--------|-------------------------------------|----------------------------------|
| 400    | `{ "error": "Empty Authorization" }`| Header ausente ou string vazia   |
| 404    | `{ "error": "User not found" }`     | Nenhuma ONG com esse ID          |

---

### GET /incidents

Lista todos os casos com ONG aninhada, paginados.

**Autenticação:** nenhuma

**Query params:**

| Parâmetro | Tipo    | Padrão | Descrição     |
|-----------|---------|--------|---------------|
| `page`    | integer | 1      | Página (1-based, 10 itens por página) |

**Response 200:**

```json
[
  {
    "id": 1,
    "title": "Cachorro atropelado",
    "description": "Precisa de cirurgia urgente",
    "value": "120.50",
    "created_at": "2026-04-13T12:00:00.000Z",
    "ong": {
      "id": "A3F8B2C1",
      "name": "Nome da ONG",
      "email": "contato@ong.org",
      "cellphone": "11999998888",
      "city": "São Paulo",
      "uf": "SP",
      "created_at": "2026-04-13T12:00:00.000Z"
    }
  }
]
```

**Atenção:** o campo `value` é sempre retornado como **string** (ex.: `"120.50"`), não como número. O campo `ong_id` não aparece no objeto raiz do caso. O objeto `ong` aninhado não inclui `updated_at`.

**Headers de resposta:**

| Header          | Descrição                                  |
|-----------------|--------------------------------------------|
| `X-Total-Count` | Total de casos cadastrados (string numérica) |

---

### POST /incidents

Cria um novo caso vinculado à ONG autenticada.

**Autenticação:** header `Authorization` com o `ong_id` bruto

**Request body:**

```json
{
  "title": "Título do caso",
  "description": "Descrição detalhada",
  "value": 120.50
}
```

| Campo         | Tipo             | Obrigatório |
|---------------|------------------|-------------|
| `title`       | string           | sim         |
| `description` | string           | sim         |
| `value`       | number ou string | sim         |

**Response 200:**

```json
{ "id": 1 }
```

O `id` é um inteiro autoincremental do banco.

**Erros:**

| Status | Body                                | Quando                                  |
|--------|-------------------------------------|-----------------------------------------|
| 400    | `{ "error": "Empty Authorization" }`| Header Authorization ausente            |
| 400    | `{ "statusCode": 400, ... }`        | Campos obrigatórios ausentes (Zod)      |

---

### DELETE /incidents/:id

Remove um caso pelo ID. Só a ONG dona do caso pode deletá-lo.

**Autenticação:** header `Authorization` com o `ong_id` bruto

**Path params:**

| Parâmetro | Tipo    | Descrição         |
|-----------|---------|-------------------|
| `id`      | integer | ID do caso        |

**Response 204:** corpo vazio (no content)

**Erros:**

| Status | Body                                   | Quando                                     |
|--------|----------------------------------------|--------------------------------------------|
| 400    | `{ "error": "Empty Authorization" }`   | Header Authorization ausente               |
| 401    | `{ "error": "Operation not permitted." }` | Caso pertence a outra ONG (com ponto final) |
| 404    | `{ "error": "Register not found" }`    | Caso não existe                            |

> **Atenção:** a mensagem de 401 é `"Operation not permitted."` — com **ponto final**. Esse é o string exato do código legado.

---

### GET /profile/incidents

Lista os casos da ONG autenticada, paginados.

**Autenticação:** header `Authorization` com o `ong_id` bruto

**Query params:**

| Parâmetro | Tipo    | Padrão | Descrição     |
|-----------|---------|--------|---------------|
| `page`    | integer | 1      | Página (1-based, 10 itens por página) |

**Response 200:**

Mesmo shape de `GET /incidents` — array de casos com ONG aninhada, filtrado para os casos da ONG autenticada.

**Headers de resposta:**

| Header          | Descrição                                                   |
|-----------------|-------------------------------------------------------------|
| `X-Total-Count` | Total de casos da ONG autenticada (string numérica)         |

**Erros:**

| Status | Body                                | Quando                         |
|--------|-------------------------------------|--------------------------------|
| 400    | `{ "error": "Empty Authorization" }`| Header Authorization ausente   |
| 404    | `{ "error": "User not found" }`     | ONG não encontrada pelo ID     |

---

### Shape de erro de validação (Zod)

Quando campos obrigatórios estão ausentes ou com formato inválido:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Request validation error",
  "issues": [
    {
      "code": "invalid_type",
      "expected": "string",
      "path": ["email"],
      "message": "Required"
    }
  ]
}
```

### Paginação

Todas as rotas paginadas retornam **10 itens por página**. O header `X-Total-Count` contém o total de registros da query completa (não da página atual) — use-o para calcular o número de páginas e saber quando parar de paginar.

```
X-Total-Count: 42
```

---

## Testes

A suíte está organizada em 3 camadas:

| Camada        | Diretório               | Finalidade                                                    |
|---------------|-------------------------|---------------------------------------------------------------|
| **Contract**  | `tests/contract/`       | Snapshots dos 9 endpoints — garantem que nenhuma mudança quebra o shape que web/mobile consomem |
| **Unit**      | `tests/unit/`           | Services, error handler e utilitários isolados com banco real |
| **Integration** | `tests/integration/`  | Casos de erro, paginação e autenticação via `buildApp()` + `app.inject()` |

### Executar

```bash
# Todos os testes
npm test

# Com relatório de cobertura
npm run test:coverage

# Apenas os testes de contrato
npm test -- --run tests/contract
```

### Thresholds de cobertura (configurados em `vitest.config.ts`)

| Métrica     | Threshold |
|-------------|-----------|
| Lines       | ≥ 90%     |
| Branches    | ≥ 80%     |
| Functions   | ≥ 90%     |
| Statements  | ≥ 90%     |

O banco de teste (`bethehero_test`) roda na porta **5433** via Docker — totalmente separado do banco de desenvolvimento. As migrations são aplicadas automaticamente pelo `globalSetup` do Vitest antes de qualquer teste rodar.

---

## Out of Scope

Esta versão mantém paridade 1:1 com o legado. As seguintes features foram deliberadamente deixadas fora do escopo:

- **Sem JWT / autenticação real** — o header `Authorization` carrega o `ong_id` bruto (sem criptografia)
- **Sem rate limiting / helmet** — a ser implementado em v2
- **CORS aberto a todas as origens** — herança do legado; restringir origens é escopo de v2
- **Sem deploy / CI** — ambiente local apenas
- **Sem seed script** — banco começa vazio; crie dados via API

---

## ⚠ Security Note — Known Risk (v2 milestone)

O mecanismo de autenticação atual é **intencionalmente inseguro por design de paridade**:

- O header `Authorization` carrega o `ong_id` bruto (string hex de 8 chars) sem nenhuma assinatura ou criptografia.
- Qualquer pessoa que conheça (ou adivinhe) o ID de uma ONG pode impersonar essa ONG em `POST /incidents`, `DELETE /incidents/:id` e `GET /profile/incidents`.
- O espaço de IDs é 16M possibilidades (4 bytes hex) — trivialmente brute-forçável.

**Isso é um risco de segurança conhecido e deliberado** nesta versão, mantido para paridade funcional 1:1 com o código legado. A decisão está documentada em `.planning/PROJECT.md` (seção "Out of Scope").

**Remediação planejada para v2:** substituir o `ong_id` bruto por JWT assinado com bcrypt para hash de senha — ver milestone v2 do projeto.

---

*Refatorado em abril/2026 como parte do roadmap Be The Hero. Veja `.planning/phases/01-api-refactor/` para o histórico completo de decisões e planos.*
