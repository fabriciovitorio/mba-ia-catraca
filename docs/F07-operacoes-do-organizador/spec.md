# Especificação técnica · F07 · Operações do organizador

[PRD](../PRD.md) · Dependências diretas: F03, F04

## Visão técnica

F07 complementa a página de gestão com check-in, cancelamento e painel. Reusa a autorização por proprietário de F03 e as operações transacionais de F04.

## Interfaces

`GET /organizador/eventos/:id` inclui painel e formulários. `POST /organizador/eventos/:id/check-in` e `POST /organizador/eventos/:id/cancelar` exigem sessão de organizador, CSRF e propriedade antes de consultar ingressos. Após ação, renderizar ou redirecionar por 303 para a mesma página com mensagem. Eventos cancelados podem mostrar “Evento cancelado” no lugar do check-in e não oferecem edição ou publicação.

## Check-in e concorrência

Adquira primeiro o bloqueio no evento, confira propriedade, procure o código nesse evento, só então aplique a ordem de R10. Se nenhum impedimento, faça a atualização condicional de `checked_in_at`. Duas tentativas simultâneas do mesmo ingresso obtêm uma entrada liberada e uma já utilizada. F04 controla a transação de cancelamento definitiva com o mesmo bloqueio.

## Painel e testes

Use uma única consulta agregada para obter contagens coerentes para ambos os canais. Receita é soma em centavos do preço registrado de confirmados, inclusive check-in. Após cancelamento, as vagas são zero e os estornados permanecem contados. Teste ordem das mensagens, autorização direta, receita com preços distintos, cancelamento e resultado tardio. Exercite os canais via F04 na avaliação independente e via interfaces finais na entrega.
