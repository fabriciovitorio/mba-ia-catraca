# Contrato de Compra pela vitrine e meus ingressos · F05

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

F01–F04 integradas. Um evento publicado com vaga, participantes distintos e simulador padrão. Use a interface de F04 para preparar uma reserva de outro canal sem exigir F06.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F05-01 | Um participante autenticado pode comprar um ingresso pela vitrine e ver o evento, o status em português e o código em “Meus ingressos”. Uma compra com final `0001` aparece pendente e depois confirmada em até cinco segundos. A lista mostra apenas as compras desse participante. | UI-COMPRA-01 |
| AC-F05-02 | Enquanto pendentes e confirmados ocuparem todas as vagas, a vitrine exibe “Ingressos esgotados” no lugar da compra ou em resposta à tentativa. A recusa volta a liberar a vaga. | UI-LOTACAO-01 |
| XF-04 | O participante recém-cadastrado pode comprar, sair, entrar de novo e ver apenas seus ingressos. | UI-COMPRA-01 |
| XF-05 | A reserva pendente ocupa a última vaga da vitrine. A recusa simulada volta a disponibilizá-la para compra. | UI-LOTACAO-01 |

## Interface

**Modo de verificação.** Use um navegador e registre o texto, as ações e o resultado observado.

### `UI-COMPRA-01`

- **Dado** dois participantes, um deles recém-cadastrado, e um evento com vaga.
- **Quando** comprar com cartão final 0001, observar “Meus ingressos”, recarregar até cinco segundos, sair e entrar novamente; abrir a lista com o outro participante.
- **Então** a própria lista mostra evento, código e status pendente seguido de confirmado; o outro participante não vê o ingresso.

### `UI-LOTACAO-01`

- **Dado** um evento com uma vaga e uma reserva pendente que vai ser recusada.
- **Quando** abrir a vitrine e tentar comprar antes da recusa, depois recarregar após a recusa.
- **Então** a tela exibe “Ingressos esgotados” enquanto a vaga está ocupada e volta a aceitar compra depois da liberação.
