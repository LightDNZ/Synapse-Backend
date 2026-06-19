# Synapse Backend

Backend da plataforma Synapse para simulações ESG multiagente no agronegócio brasileiro.

O objetivo deste backend é receber um cenário ESG, distribuir a análise entre agentes especializados, consolidar os resultados com um supervisor e persistir tudo de forma rastreável para uso operacional e experimental.

## Sumário

1. [Visão geral](#visão-geral)
2. [Arquitetura](#arquitetura)
3. [Requisitos](#requisitos)
4. [Executar localmente](#executar-localmente)
5. [Configuração](#configuração)
6. [Ollama](#ollama)
7. [Modelo de dados](#modelo-de-dados)
8. [Fluxo de execução](#fluxo-de-execução)
9. [API](#api)
10. [Persistência experimental](#persistência-experimental)
11. [Testes](#testes)
12. [Troubleshooting](#troubleshooting)

## Visão geral

Stack principal:

- Node.js
- TypeScript
- Express
- Prisma ORM
- PostgreSQL
- Redis
- JWT
- Docker
- Ollama

Princípios arquiteturais aplicados:

- Clean Architecture
- SOLID
- Repository Pattern
- Dependency Injection
- API REST

O backend foi estruturado para suportar novos agentes futuramente sem precisar reescrever o fluxo principal.

## Arquitetura

Fluxo de alto nível:

```mermaid
flowchart TD
	U[Usuário] --> A[API REST]
	A --> O[Orquestrador]
	O --> P[Execução paralela dos agentes]
	P --> S[Supervisor]
	S --> R[Resposta final]
	O --> D[Persistência]
	S --> D
	P --> D
```

Responsabilidades principais:

- A API REST valida entrada, autentica o usuário e expõe endpoints de consulta.
- O orquestrador coordena o ciclo de simulação e controla timeout, persistência e logs.
- Os agentes analisam o cenário de forma independente, sem compartilhar histórico entre si.
- O supervisor consolida as análises e produz a resposta final.
- O repositório Prisma persiste execuções, resultados, logs e runs experimentais.

## Requisitos

- Node.js 20 ou superior
- Docker e Docker Compose
- PostgreSQL local ou via Docker
- Redis local ou via Docker
- Ollama rodando localmente com o modelo `qwen3.5:9b` ou equivalente configurado em `.env`

## Executar localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Subir PostgreSQL e Redis

```bash
docker compose up -d postgres redis
```

### 3. Configurar variáveis de ambiente

Copie `.env.example` para `.env` e ajuste os valores de acordo com o seu ambiente.

### 4. Gerar Prisma Client

```bash
npm run prisma:generate
```

### 5. Aplicar migrations

```bash
npm run prisma:migrate
```

### 6. Iniciar a API

```bash
npm run dev
```

### 7. Validar build e testes

```bash
npm run build
npm test
```

### 8. Verificar saúde da API

```bash
curl http://localhost:3333/api/health
```

Resposta esperada:

```json
{
	"status": "ok",
	"service": "Synapse",
	"timestamp": "2026-06-19T12:00:00.000Z"
}
```

## Configuração

### Variáveis de ambiente

| Variável | Descrição | Exemplo |
| --- | --- | --- |
| `NODE_ENV` | Ambiente de execução | `development` |
| `PORT` | Porta HTTP da API | `3333` |
| `APP_NAME` | Nome do serviço | `Synapse` |
| `DATABASE_URL` | String de conexão PostgreSQL | `postgresql://postgres:postgres@localhost:5432/synapse?schema=public` |
| `REDIS_URL` | URL do Redis | `redis://localhost:6379` |
| `JWT_SECRET` | Segredo para assinatura do JWT | `change-me` |
| `JWT_EXPIRES_IN` | Tempo de expiração do token | `1d` |
| `OLLAMA_BASE_URL` | Base URL do servidor Ollama | `http://localhost:11434` |
| `OLLAMA_MODEL` | Modelo usado pelos agentes | `qwen3.5:9b` |

### Observações sobre o `.env`

- `DATABASE_URL` e `REDIS_URL` precisam apontar para serviços acessíveis na máquina.
- `JWT_SECRET` deve ser um valor forte em ambientes reais.
- `OLLAMA_MODEL` deve corresponder ao modelo efetivamente carregado no Ollama.

## Ollama

O backend se comunica com o Ollama via HTTP.

### Subir o Ollama localmente

```bash
ollama serve
ollama pull qwen3.5:9b
```

### Modelo usado pelos agentes

Todos os agentes usam o mesmo modelo configurado em `OLLAMA_MODEL`.

### Estratégia de robustez

- Cada agente possui um system prompt próprio.
- O histórico não é compartilhado entre agentes.
- Se o modelo devolver texto fora de JSON, o backend usa fallback seguro.
- O supervisor também possui fallback determinístico para evitar quebra da simulação.

## Modelo de dados

Entidades principais do Prisma:

- `User`
- `Simulation`
- `Scenario`
- `AgentExecution`
- `AgentResponse`
- `SimulationResult`
- `Log`
- `ExperimentRun`

### O que cada entidade armazena

- `User`: autenticação, nome, email e perfil.
- `Simulation`: metadados da simulação e vínculo com o usuário.
- `Scenario`: payload completo enviado pelo usuário.
- `AgentExecution`: status, entrada, saída e timing de cada agente.
- `AgentResponse`: resposta estruturada do agente após a execução.
- `SimulationResult`: consolidado final do supervisor.
- `Log`: trilha de auditoria e observabilidade.
- `ExperimentRun`: trilha experimental completa para reprodutibilidade.

## Fluxo de execução

1. O usuário autentica com `POST /api/auth/login` ou cria conta com `POST /api/auth/register`.
2. O cliente envia um cenário ESG para `POST /api/simulations`.
3. O orquestrador cria o registro da simulação e persiste logs iniciais.
4. Ao executar `POST /api/simulations/:id/execute`, o sistema dispara agentes em paralelo com `Promise.all()`.
5. Cada agente chama o Ollama com seu prompt próprio e salva sua execução.
6. O supervisor consolida as análises e gera a resposta final.
7. O backend persiste `SimulationResult`, `ExperimentRun` e logs de auditoria.

## API

### Autenticação

#### `POST /api/auth/register`

Cria um usuário e retorna token JWT.

Exemplo de payload:

```json
{
	"name": "Alice Silva",
	"email": "alice@empresa.com",
	"password": "senhaSuperSegura123",
	"role": "OPERATOR"
}
```

Resposta:

```json
{
	"user": {
		"id": "uuid",
		"name": "Alice Silva",
		"email": "alice@empresa.com",
		"role": "OPERATOR",
		"createdAt": "2026-06-19T12:00:00.000Z",
		"updatedAt": "2026-06-19T12:00:00.000Z"
	},
	"token": "jwt-token"
}
```

#### `POST /api/auth/login`

Autentica um usuário existente e retorna token JWT.

Exemplo de payload:

```json
{
	"email": "alice@empresa.com",
	"password": "senhaSuperSegura123"
}
```

### Simulações

Todos os endpoints de simulação exigem header:

```http
Authorization: Bearer <jwt>
```

#### `GET /api/simulations`

Lista simulações do usuário autenticado com paginação.

Query params:

- `page` default `1`
- `limit` default `20`

Exemplo:

```bash
curl -H "Authorization: Bearer <jwt>" "http://localhost:3333/api/simulations?page=1&limit=10"
```

Resposta:

```json
{
	"items": [],
	"total": 0
}
```

#### `POST /api/simulations`

Cria uma simulação em estado `DRAFT`.

Payload:

```json
{
	"title": "Simulação de expansão agrícola com foco ESG",
	"description": "Avaliar impactos ambientais, regulatórios e financeiros em um cenário de expansão da produção.",
	"scenario": {
		"sector": "Agronegócio",
		"region": "Centro-Oeste",
		"description": "Expansão da produção de soja com risco de pressão sobre água e uso de solo.",
		"assumptions": [
			"Câmbio estável no curto prazo",
			"Demanda externa continua forte"
		],
		"constraints": [
			"Sem expansão sobre áreas protegidas",
			"Cumprimento integral de legislação ambiental"
		],
		"metadata": {
			"companySize": "large",
			"exportShare": 0.68
		}
	}
}
```

Resposta resumida:

```json
{
	"id": "uuid",
	"title": "Simulação de expansão agrícola com foco ESG",
	"description": "Avaliar impactos ambientais, regulatórios e financeiros em um cenário de expansão da produção.",
	"status": "DRAFT",
	"createdAt": "2026-06-19T12:00:00.000Z",
	"updatedAt": "2026-06-19T12:00:00.000Z",
	"scenario": {
		"sector": "Agronegócio",
		"region": "Centro-Oeste",
		"description": "Expansão da produção de soja com risco de pressão sobre água e uso de solo.",
		"assumptions": [
			"Câmbio estável no curto prazo",
			"Demanda externa continua forte"
		],
		"constraints": [
			"Sem expansão sobre áreas protegidas",
			"Cumprimento integral de legislação ambiental"
		],
		"metadata": {
			"companySize": "large",
			"exportShare": 0.68
		}
	}
}
```

#### `POST /api/simulations/:id/execute`

Executa a simulação, dispara os agentes, chama o supervisor e persiste o consolidado.

Resposta típica:

```json
{
	"summary": "Resumo executivo da simulação...",
	"esgScore": 82,
	"environmentalRisk": "Risco ambiental moderado...",
	"financialRisk": "Risco financeiro controlado...",
	"regulatoryRisk": "Conformidade adequada, com atenção a...",
	"reputationRisk": "Imagem corporativa estável, porém sensível a...",
	"recommendations": [
		"Reforçar monitoramento hídrico",
		"Revisar política de compliance",
		"Estabelecer plano de comunicação com stakeholders"
	],
	"confidence": 0.93
}
```

#### `GET /api/simulations/:id/result`

Retorna o resultado consolidado salvo em `SimulationResult`.

#### `GET /api/simulations/:id/executions`

Lista as execuções dos agentes com status, tempo e eventual erro.

#### `GET /api/simulations/:id/logs`

Lista logs da simulação.

Query params:

- `page`
- `limit`
- `level` opcional: `DEBUG | INFO | WARN | ERROR`

#### `GET /api/simulations/:id/experiment-runs`

Retorna a trilha experimental persistida com snapshot, outputs e métricas.

Exemplo de uso:

```bash
curl -H "Authorization: Bearer <jwt>" \
	"http://localhost:3333/api/simulations/<uuid>/experiment-runs"
```

### Campos retornados em `ExperimentRun`

- `id`
- `simulationId`
- `userId`
- `model`
- `promptVersion`
- `status`
- `scenarioSnapshot`
- `agentOutputs`
- `supervisorOutput`
- `metrics`
- `errorMessage`
- `startedAt`
- `finishedAt`
- `durationMs`
- `createdAt`
- `updatedAt`

## Persistência experimental

Cada execução completa de simulação gera um `ExperimentRun` separado, com o objetivo de permitir:

- reprodutibilidade
- auditoria
- comparação entre cenários
- análise de qualidade de prompt
- análise de estabilidade do modelo

Isso é especialmente útil quando você quiser comparar diferentes prompts, modelos ou cenários com a mesma estrutura de entrada.

### Ciclo recomendado de experimentação

1. Criar a simulação.
2. Executar a simulação com o cenário base.
3. Consultar o consolidado final.
4. Consultar os logs e a trilha experimental.
5. Ajustar prompt, cenário ou parâmetros.
6. Reexecutar e comparar os `ExperimentRun` gerados.

### O que é persistido

- snapshot do cenário no momento da execução
- modelo e versão do prompt
- status da execução experimental
- saída parcial dos agentes
- saída final do supervisor
- métricas agregadas da execução
- duração total
- mensagens de erro, se houver

## Testes

### Rodar a suíte

```bash
npm test
```

Cobertura atual:

- parsing resiliente dos agentes quando o Ollama retorna texto fora de JSON
- fallback do supervisor em resposta inválida
- rotas de autenticação
- rotas de simulação
- paginação do histórico
- consulta de resultado, logs e experiment runs

## Troubleshooting

### A API não sobe porque faltam variáveis de ambiente

Confirme se `.env` existe e contém:

- `DATABASE_URL`
- `REDIS_URL`
- `JWT_SECRET`
- `OLLAMA_BASE_URL`

### Prisma reclama de migração ou schema

Rode:

```bash
npm run prisma:generate
npm run prisma:migrate
```

### O Ollama retorna erro de conexão

Verifique se o serviço está ativo:

```bash
ollama serve
```

E se o modelo foi baixado:

```bash
ollama pull qwen3.5:9b
```

### A rota responde 401 ou 403

- `401`: token ausente ou inválido.
- `403`: o usuário autenticado não é dono da simulação consultada.

### O resultado vem incompleto ou com fallback

Isso pode acontecer quando o Ollama retorna texto não estruturado. O backend foi desenhado para degradar com segurança em vez de quebrar o fluxo.

## Estrutura resumida do projeto

```text
src/
	api/
		controllers/
		routes/
		middlewares/
	config/
	core/
		agents/
		orchestrator/
		supervisor/
		repositories/
		services/
		errors/
	database/
	models/
	prompts/
	repositories/
	utils/
tests/
prisma/
```

## Observações finais

- A API trabalha apenas com dados do usuário autenticado.
- Os agentes são independentes e não compartilham histórico entre si.
- O supervisor recebe somente as respostas dos demais agentes.
- `ExperimentRun` complementa `SimulationResult` e é a base para análise comparativa e resultados experimentais sólidos.