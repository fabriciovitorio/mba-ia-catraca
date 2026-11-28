# Catraca

Plataforma local de eventos e ingressos. A infraestrutura inicial disponibiliza a página do projeto, o banco de dados e a verificação de saúde.

## Como rodar

Pré-requisitos: Git, Docker em execução e Docker Compose com suporte a `up --wait`. A primeira execução baixa as imagens e dependências. Node.js e PostgreSQL rodam nos contêineres.

| Ação | Comando |
| --- | --- |
| Subir o ambiente, migrar o banco e carregar os dados iniciais | `./scripts/up.sh` |
| Reexecutar a carga inicial | `./scripts/seed.sh` |
| Rodar lint, compilação e testes automatizados em ambiente isolado | `./scripts/gates.sh` |
| Derrubar o ambiente, preservando os dados locais | `./scripts/down.sh` |

A aplicação web e a futura API de parceiros usam a mesma origem, `http://localhost:3000`. Em `http://localhost:3000/health`, a resposta saudável inclui `"gateway": "simulado"`. Nenhuma chave de pagamento é necessária.

Para rodar duas cópias, use um `COMPOSE_PROJECT_NAME` único e um `CATRACA_PORT` livre em cada uma. Mantenha o mesmo nome de projeto ao executar a carga inicial, consultar logs e derrubar aquela cópia.

## Artefatos

- [Regras do projeto](AGENTS.md)
- [PRD, dependências e critérios de aceite](docs/PRD.md)
- [Progresso, caminhos das especificações e relatórios mais recentes](docs/prd_progress.json)
- [Contrato da infraestrutura local](docs/F01-infraestrutura-local/contract.md)

## Contas de demonstração

A carga inicial cria as contas abaixo para uso local. A entrada fica em `/entrar` e o cadastro de novos participantes fica em `/cadastro`.

| Perfil | E-mail | Senha pública de demonstração |
| --- | --- | --- |
| Organizador A | `organizador.a@catraca.test` | `DemoCatracaA2026` |
| Organizador B | `organizador.b@catraca.test` | `DemoCatracaB2026` |
| Participante | `participante@catraca.test` | `DemoCatracaP2026` |

## Gestão de eventos

Entre com uma conta de organizador e abra **Meus eventos**. Crie um rascunho preenchendo a data e a hora no horário de Brasília. A página de gestão tem um endereço próprio e permite ajustar os dados e publicar. A vitrine em `/` lista os eventos publicados.

## Núcleo de ingressos e pagamentos

A compra registra um ingresso pendente e uma tarefa de pagamento na mesma transação. Compras, alterações de lotação e cancelamentos disputam o mesmo bloqueio de linha por evento no PostgreSQL. Após obter o bloqueio, a compra conta pendentes e confirmados antes de decidir se há vaga.

O serviço `worker` processa tarefas persistidas. A configuração padrão usa respostas após 3 ou 35 segundos, conforme o final do cartão. Um reinício retoma tarefas pendentes e resultados tardios preservam os estados de ingressos em eventos cancelados. O número do cartão não é armazenado.

`./scripts/gates.sh` inclui os testes de integração em `tests/ingressos.test.ts`. Eles exercitam as interfaces da F04 em PostgreSQL e iniciam o worker real para verificar os prazos. Essa parte do gate leva cerca de 35 segundos. A compra pela vitrine, a API de parceiros e a ação de cancelamento na gestão serão expostas pelas funcionalidades da próxima onda.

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
