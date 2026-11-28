# Contrato de API de parceiros · F06

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

F01–F04 integradas. URL e chave de demonstração documentadas. Prepare eventos publicados, rascunho e cancelado pelo ambiente F03–F04. Prepare ingresso da vitrine pelo serviço F04 com uma conta participante.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F06-01 | As três rotas exigem `X-Api-Key` com a chave de demonstração do README. Chave ausente ou inválida retorna HTTP 401 e `{"error":"unauthorized"}` antes das demais verificações. | API-CHAVE-01 |
| AC-F06-02 | `GET /api/partner/events` retorna 200 e uma lista de eventos publicados e não cancelados, com `id` textual, `name`, `startsAt` em formato ISO, `priceCents` inteiro e `availableSeats` inteiro. | API-EVENTOS-01 |
| AC-F06-03 | `POST /api/partner/events/{eventId}/purchases` recebe JSON com `buyerEmail` e `cardNumber` de 16 dígitos. Após a chave, a ordem é corpo inválido (422 `{"error":"invalid_request"}`), evento inexistente, em rascunho ou cancelado (404 `{"error":"event_not_available"}`) e falta de vagas (409 `{"error":"sold_out"}`). Sucesso retorna 202 com `ticketId` textual, `code` único e `status:"pending"`. O ingresso do parceiro fica sem vínculo a uma conta de participante. | API-COMPRA-01 |
| AC-F06-04 | `GET /api/partner/tickets/{ticketId}` retorna 200 para ingressos de qualquer canal, com `ticketId` textual, `code`, `eventId` textual, `status` da API e `checkedIn` booleano. Ingresso inexistente retorna 404 `{"error":"ticket_not_found"}`. | API-INGRESSO-01 |
| AC-F06-05 | Em duas rodadas sobre eventos novos com lotação cinco, 30 compras simultâneas pela API produzem exatamente cinco respostas 202 e 25 respostas 409 em cada rodada. | E2E-RAJADA-01 |
| XF-06 | O rascunho fica fora da lista de parceiros e retorna 404 na compra. Publicar o evento mostra seu preço vigente na lista. | API-EVENTOS-01 |
| XF-07 | As rotas de parceiros refletem a disponibilidade e o estado compartilhado dos ingressos. Pendentes ocupam vagas, recusas liberam vagas e compras simultâneas respeitam a lotação exata. | API-COMPRA-01, API-INGRESSO-01, E2E-RAJADA-01 |

## API HTTP

**Modo de verificação.** Faça requisições HTTP e capture códigos, cabeçalhos relevantes e corpos.

### `API-CHAVE-01`

- **Dado** as três rotas, incluindo um POST de corpo inválido.
- **Quando** chamar cada rota sem chave e com chave inválida.
- **Então** todas as respostas são 401 com `{"error":"unauthorized"}`.

### `API-EVENTOS-01`

- **Dado** eventos rascunho, publicado e cancelado.
- **Quando** listar, tentar comprar o rascunho, publicar e listar novamente.
- **Então** a lista contém apenas publicados não cancelados, com os cinco campos e tipos previstos; o rascunho recusa compra com 404 e passa a aparecer com o preço vigente após publicação.

### `API-COMPRA-01`

- **Dado** chave válida, eventos indisponível, cheio e com vaga.
- **Quando** combinar corpos inválidos com eventos inválidos e lotados, testar os erros com corpo válido e comprar a última vaga com cartão lento recusado.
- **Então** os erros seguem 422, 404 e 409 com seus códigos exatos; o sucesso retorna 202 com ID, código e pendente sem conta vinculada; a compra ocupa vaga e a recusa libera a vaga.

### `API-INGRESSO-01`

- **Dado** um ingresso de cada canal e um identificador inexistente.
- **Quando** consultar ambos antes e depois da liquidação e consultar o inexistente.
- **Então** os dois retornam o objeto previsto com estado e check-in coerentes; o desconhecido retorna 404 com `ticket_not_found`.

## Ponta a ponta

**Modo de verificação.** Exercite as superfícies envolvidas no mesmo ambiente e registre a sequência e o estado final.

### `E2E-RAJADA-01`

- **Dado** dois eventos novos com lotação cinco.
- **Quando** enviar 30 compras HTTP válidas simultâneas por evento com final 0001 e consultar os ingressos aceitos.
- **Então** cada rodada produz cinco respostas 202 e 25 respostas 409; após liquidação há cinco confirmações e zero vagas.
