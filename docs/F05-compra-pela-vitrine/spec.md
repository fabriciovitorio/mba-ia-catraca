# Especificação técnica · F05 · Compra pela vitrine e meus ingressos

[PRD](../PRD.md) · Dependências diretas: F02, F04

## Visão técnica

F05 entrega a compra pela vitrine e a consulta pessoal. Consome sessão de participante de F02 e a reserva, disponibilidade e consulta de F04. Usa HTML renderizado no servidor.

## Interfaces

A vitrine de F03 recebe controle de compra por evento. `GET /eventos/:id/comprar` mostra o formulário e `POST /eventos/:id/comprar` valida sessão e CSRF, encaminha o cartão para a validação compartilhada e chama `reservarIngresso`. Responde 303 para `/meus-ingressos` após a reserva. Cartão inválido retorna 422, evento indisponível 404 e lote esgotado 409 com “Ingressos esgotados”. `GET /meus-ingressos` usa exclusivamente o participante da sessão e mostra evento, status em português e código.

## Responsabilidades e dados

F05 possui as rotas, formulários e componente de compra. O coordenador ajusta a composição comum se necessário. O comprador usa e-mail e ID da sessão, sem campos livres para selecionar outra conta. F04 possui valores, estados e persistência. A página usa disponibilidade atual na renderização e o POST sempre repete a validação de capacidade na transação.

## Estratégia de testes

Exercitar compra válida e inválida, atualização após recarregar, acesso sem sessão e com perfil indevido, isolamento entre dois participantes e lotação esgotada seguida de recusa. Usar apenas o núcleo F04 para preparar compras de outro canal no contrato independente.
