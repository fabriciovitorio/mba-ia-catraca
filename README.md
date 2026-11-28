# Catraca

Plataforma local de eventos e ingressos. Organizadores administram eventos e fazem check-in. Participantes compram na vitrine, e sistemas parceiros integram as compras pela API.

## Como rodar

Pré-requisitos: Git, Docker em execução e Docker Compose com suporte a `up --wait`. A primeira execução baixa as imagens e dependências. Node.js e PostgreSQL rodam nos contêineres.

| Ação | Comando |
| --- | --- |
| Subir o ambiente, migrar o banco e carregar os dados iniciais | `./scripts/up.sh` |
| Reexecutar a carga inicial | `./scripts/seed.sh` |
| Rodar lint, compilação e testes automatizados em ambiente isolado | `./scripts/gates.sh` |
| Derrubar o ambiente, preservando os dados locais | `./scripts/down.sh` |

A aplicação web (`WEB`) e a API de parceiros (`API`) usam a mesma origem, `http://localhost:3000`. Em `http://localhost:3000/health`, a resposta saudável inclui `"gateway": "simulado"`. Nenhuma chave de pagamento é necessária.

Para rodar duas cópias, use um `COMPOSE_PROJECT_NAME` único e um `CATRACA_PORT` livre em cada uma. Mantenha o mesmo nome de projeto ao executar a carga inicial, consultar logs e derrubar aquela cópia.

## Artefatos

- [Regras do projeto](AGENTS.md)
- [PRD, dependências e critérios de aceite](docs/PRD.md)
- [Progresso, caminhos das especificações e relatórios mais recentes](docs/prd_progress.json)
- [Validação final em clone limpo](docs/validacao-final.md)

Cada pasta contém especificação, plano, contrato e os relatórios de avaliação correspondentes.

| Funcionalidade | Artefatos | PR |
| --- | --- | --- |
| F01 · Infraestrutura local | [Pasta da F01](docs/F01-infraestrutura-local/) | [#1](https://github.com/fabriciovitorio/mba-ia-catraca/pull/1) |
| F02 · Contas e sessões | [Pasta da F02](docs/F02-contas-e-sessoes/) | [#2](https://github.com/fabriciovitorio/mba-ia-catraca/pull/2) |
| F03 · Gestão de eventos e vitrine | [Pasta da F03](docs/F03-gestao-de-eventos-e-vitrine/) | [#3](https://github.com/fabriciovitorio/mba-ia-catraca/pull/3) |
| F04 · Ingressos e pagamentos | [Pasta da F04](docs/F04-ingressos-e-pagamentos/) | [#4](https://github.com/fabriciovitorio/mba-ia-catraca/pull/4) |
| F05 · Compra pela vitrine | [Pasta da F05](docs/F05-compra-pela-vitrine/) | [#5](https://github.com/fabriciovitorio/mba-ia-catraca/pull/5) |
| F06 · API de parceiros | [Pasta da F06](docs/F06-api-de-parceiros/) | [#6](https://github.com/fabriciovitorio/mba-ia-catraca/pull/6) |
| F07 · Operações do organizador | [Pasta da F07](docs/F07-operacoes-do-organizador/) | [#7](https://github.com/fabriciovitorio/mba-ia-catraca/pull/7) |

A F05 e a F06 foram desenvolvidas em worktrees separadas na onda 5. Os intervalos de implementação dos PRs #5 e #6 se sobrepõem.

## Contas de demonstração

A carga inicial cria as contas abaixo para uso local. A entrada fica em `/entrar` e o cadastro de novos participantes fica em `/cadastro`.

| Perfil | E-mail | Senha pública de demonstração |
| --- | --- | --- |
| Organizador A | `organizador.a@catraca.test` | `DemoCatracaA2026` |
| Organizador B | `organizador.b@catraca.test` | `DemoCatracaB2026` |
| Participante | `participante@catraca.test` | `DemoCatracaP2026` |

## Gestão de eventos

Entre com uma conta de organizador e abra **Meus eventos**. Crie um rascunho preenchendo a data e a hora no horário de Brasília. A página de gestão tem um endereço próprio e permite ajustar os dados e publicar. A vitrine em `/` lista os eventos publicados. O participante compra na vitrine e acompanha o ingresso em **Meus ingressos**. Na gestão, o organizador acompanha o painel, registra check-ins e pode cancelar um evento publicado.

## Decisões técnicas

O projeto usa Node.js 24 LTS, TypeScript e Fastify com HTML renderizado no servidor. A vitrine e a API compartilham a mesma origem e o núcleo de ingressos. O PostgreSQL mantém os registros e coordena transações entre processos. Docker Compose torna o ambiente reproduzível com uma única subida.

### Lotação e pagamentos

A compra registra um ingresso pendente e uma tarefa de pagamento na mesma transação. Compras, alterações de lotação e cancelamentos disputam o mesmo bloqueio de linha por evento no PostgreSQL. Após obter o bloqueio, a compra conta pendentes e confirmados antes de decidir se há vaga.

O serviço `worker` processa tarefas persistidas. A configuração padrão usa respostas após 3 ou 35 segundos, conforme o final do cartão. Um reinício retoma tarefas pendentes e resultados tardios preservam os estados de ingressos em eventos cancelados. O número do cartão não é armazenado.

`./scripts/gates.sh` inclui os testes de integração em `tests/ingressos.test.ts`. Eles exercitam as interfaces da F04 em PostgreSQL e iniciam o worker real para verificar os prazos. Essa parte do gate leva cerca de 35 segundos.

### Avaliação independente

Cada funcionalidade foi avaliada por um agente em contexto separado, sobre um commit identificado, com ambiente isolado e evidências por item do contrato. A validação final reuniu as funcionalidades da `main` em um clone limpo.

## API de parceiros

Use a origem da aplicação (por padrão, `http://localhost:3000`) e a chave pública de demonstração `catraca-parceiro-demo` no cabeçalho `X-Api-Key`.

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | `/api/partner/events` | Eventos publicados com preço em centavos e vagas disponíveis. |
| POST | `/api/partner/events/{eventId}/purchases` | Reserva pendente. Envie JSON com `buyerEmail` e `cardNumber`. |
| GET | `/api/partner/tickets/{ticketId}` | Situação do ingresso de qualquer canal e indicador de check-in. |

```sh
curl -H 'X-Api-Key: catraca-parceiro-demo' http://localhost:3000/api/partner/events
```
