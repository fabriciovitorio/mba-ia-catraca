# Especificação técnica · F04 · Ingressos e pagamentos

[PRD](../PRD.md) · Dependências diretas: F03

## Visão técnica e interfaces

F04 centraliza `reservarIngresso`, `listarDisponibilidade`, `buscarIngressoPorId`, `listarIngressosDoParticipante` e `cancelarEvento`. Entrada da reserva inclui evento, comprador discriminado por canal e decisão produzida pelo simulador a partir de um cartão válido. Devolve ID, código e status pendente. Erros de domínio distinguem evento indisponível e lotado. A função compartilhada `simularPagamento(cardNumber)` valida os dígitos e devolve apenas o resultado e o atraso para a reserva. A consulta de ingressos do participante inclui o nome do evento.

## Concorrência e transações

Use `READ COMMITTED` e `SELECT ... FOR UPDATE` na linha de `events`, em transação na mesma conexão. Depois de obter o bloqueio, em instrução SQL separada, conte pendentes e confirmados, valide a capacidade e insira ticket e tarefa antes do commit. A separação garante uma leitura posterior à aquisição do bloqueio. Edição de preço e lotação, cancelamento, liquidação e check-in respeitam a ordem evento antes de ingresso/tarefa. Guardas de status são reavaliadas após o bloqueio. Erro resulta em rollback.

## Persistência e gateway

`tickets(id UUID, event_id, participant_id?, buyer_email, channel, code UNIQUE, price_cents, status, checked_in_at?)` com índice de evento/status e de participante. `payment_jobs(ticket_id PK, due_at, outcome, processed_at?)` com índice de pendências por vencimento. Ticket e tarefa são gravados juntos. Cartões aceitam exatamente 16 dígitos. Somente resultado e prazo são conservados. Padrão determinístico de atraso por categoria, 3 s rápido e 35 s lento; o intervalo de consulta precisa preservar os limites do brief. O worker consulta vencimentos a cada 200 ms no ambiente padrão.

## Processamento e cancelamento

Worker consulta candidatos vencidos e, para cada candidato, abre transação, bloqueia o evento e relê tarefa e ingresso. Marca a tarefa processada junto da transição condicional de `pending` para `confirmed` ou `declined`. Reinício retoma tarefas persistidas e concorrência não duplica efeitos. No cancelamento, confirme propriedade e estado publicado, atualize evento e converta em lote `confirmed` para `refunded` e `pending` para `cancelled` na mesma transação. Uma tarefa posterior reconhece estado terminal e encerra sem mudar o ingresso.

## Estratégia de testes e fontes

Use PostgreSQL real com conexões independentes para duas rajadas, corridas de editar/reservar e cancelar/liquidar e reinício do worker. Verifique o preço registrado, cada grupo de cartões e o prazo com configuração padrão. Consulte [bloqueios no PostgreSQL 17](https://www.postgresql.org/docs/17/explicit-locking.html) e [isolamento no PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html).
