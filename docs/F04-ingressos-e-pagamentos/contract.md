# Contrato de Ingressos e pagamentos · F04

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

F01–F03 integradas. PostgreSQL e worker saudáveis. Use um teste de integração documentado que invoque as interfaces públicas de F04, com eventos isolados e relógio real para prazos do modo padrão.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F04-01 | Apenas eventos publicados e não cancelados aceitam compras. Uma compra válida cria um ingresso pendente com código único, ocupa uma vaga imediatamente e responde antes do processamento pelo gateway. A ocupação é a soma de pendentes e confirmados, inclusive confirmados com check-in. As vagas disponíveis correspondem à lotação menos a ocupação e são zero após o cancelamento. | SVC-RESERVA-01 |
| AC-F04-02 | Em cada um de dois eventos distintos com lotação cinco, 30 reservas simultâneas produzem exatamente cinco compras aceitas e 25 resultados de lotação esgotada. A ocupação no banco nunca ultrapassa a lotação. | E2E-LOTACAO-01 |
| AC-F04-03 | Cartão com comprimento diferente de 16 dígitos ou com caractere que não seja dígito é rejeitado antes da criação do ingresso. O simulador aprova o final `0001` e recusa o final `0002` ou outro final desconhecido em 2–5 segundos. O final `0003` aprova e o final `0004` recusa em 30–40 segundos. A recusa libera a vaga. | PROC-PAGAMENTO-01 |
| AC-F04-04 | A reserva registra o preço vigente na compra. A mudança de preço afeta as compras futuras. Reduzir a lotação abaixo da ocupação é rejeitado, e um aumento válido é aceito. | SVC-EDICAO-01 |
| AC-F04-05 | O cancelamento torna o evento publicado indisponível de forma irreversível. Em até dez segundos, os confirmados passam a estornados e os pendentes a cancelados. Uma aprovação ou recusa tardia preserva esses estados finais. | PROC-CANCELAMENTO-01 |
| XF-03 | Rascunho recusa reservas e a publicação as permite. A edição rejeita reduzir a lotação abaixo da ocupação e preserva os preços das compras anteriores. | SVC-EDICAO-01 |

## Serviço

**Modo de verificação.** Use as interfaces públicas por meio dos testes de integração com PostgreSQL real.

### `SVC-RESERVA-01`

- **Dado** eventos rascunho, publicado com vagas e cancelado preparados pelas interfaces disponíveis.
- **Quando** reservar uma vez por canal e consultar ingressos e vagas; tentar reservar nos eventos indisponíveis.
- **Então** cada sucesso retorna antes do resultado, cria um único pendente com código distinto e ocupa uma vaga; os indisponíveis rejeitam compras e o cancelado oferece zero vagas.

### `SVC-EDICAO-01`

- **Dado** um rascunho e uma compra que ocupa vaga após publicação.
- **Quando** tentar reservar no rascunho, publicar e reservar, reduzir a lotação abaixo da ocupação, então aumentar a lotação e o preço e reservar novamente.
- **Então** o rascunho recusa, a redução inválida falha, o aumento funciona e cada ingresso guarda o preço vigente na sua compra.

## Ponta a ponta

**Modo de verificação.** Exercite as superfícies envolvidas no mesmo ambiente e registre a sequência e o estado final.

### `E2E-LOTACAO-01`

- **Dado** dois eventos novos com cinco vagas cada.
- **Quando** liberar 30 chamadas concorrentes por evento sobre conexões independentes.
- **Então** cada evento tem cinco aceites, 25 resultados de lotação esgotada e no máximo cinco ingressos ocupando vagas.

## Processamento assíncrono

**Modo de verificação.** Use o worker real e registre as transições e os instantes observados.

### `PROC-PAGAMENTO-01`

- **Dado** eventos com vagas e simulador no modo padrão.
- **Quando** comprar com finais 0001, 0002, 0003, 0004, outro final e valores inválidos e consultar por ingresso.
- **Então** aprovações e recusas respeitam os resultados e janelas do brief, recusa libera vaga e cartão inválido não cria ingresso.

### `PROC-CANCELAMENTO-01`

- **Dado** um evento publicado com um confirmado e um pendente de atraso longo.
- **Quando** cancelar pelo serviço e observar antes e depois da resposta tardia.
- **Então** em até dez segundos o confirmado está estornado e o pendente está cancelado, a resposta tardia não altera nenhum e o evento permanece indisponível.
