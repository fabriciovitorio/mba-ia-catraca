# Especificação técnica · F06 · API de parceiros

[PRD](../PRD.md) · Dependências diretas: F03, F04

## Visão técnica e autenticação

F06 adiciona as rotas fixas da API no prefixo `/api/partner`. Exige `X-Api-Key` em cada rota por um hook Fastify `onRequest`, antes do processamento do corpo. Compare a chave em tempo constante, sem registrar cabeçalho ou cartão. A configuração local fornece chave pública de demonstração documentada. Chave ausente ou errada retorna 401 com `{"error":"unauthorized"}`. Consulte a [ordem dos hooks do Fastify 5](https://fastify.dev/docs/v5.6.x/Reference/Hooks/).

## Interfaces públicas

`GET /api/partner/events` retorna 200 com array de `{id,name,startsAt,priceCents,availableSeats}`. `startsAt` é ISO 8601, valores monetários e vagas são inteiros. `POST /api/partner/events/:eventId/purchases` recebe JSON com `buyerEmail` válido e `cardNumber` textual de 16 dígitos. Após a chave, corpo inválido (incluindo JSON malformado) retorna 422 `invalid_request`, evento inexistente, rascunho ou cancelado retorna 404 `event_not_available` e lotação esgotada retorna 409 `sold_out`. Sucesso retorna 202 `{ticketId,code,status:"pending"}`. Erros usam `{"error":"<código>"}`.

## Consulta e handoff

`GET /api/partner/tickets/:ticketId` retorna 200 `{ticketId,code,eventId,status,checkedIn}` de qualquer canal ou 404 `ticket_not_found`. IDs são strings e entradas sem UUID válido seguem o erro de recurso inexistente. F06 possui autenticação e transformação HTTP, consome metadados públicos de F03 e disponibilidade, reserva e consulta de F04. Compra parceira usa `participant_id` nulo. F05 e F07 conseguem avançar sem as rotas de F06.

## Estratégia de testes

Teste autenticação para as três rotas, ordem de erros combinados, tipos, campos, disponibilidade e consulta de ambos os canais. Para testes independentes, crie ingresso da vitrine pelo núcleo de F04. Execute duas rodadas simultâneas sobre HTTP com eventos novos e verifique também o estado após a liquidação.
