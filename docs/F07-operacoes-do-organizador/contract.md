# Contrato de Operações do organizador · F07

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

F01–F04 integradas. Use as contas de demonstração, eventos criados pela gestão e ingressos dos dois canais criados pela interface de F04. F05 e F06 entram apenas no fluxo integrado da entrega.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F07-01 | Na página de gestão, o check-in aplica a primeira condição verdadeira nesta ordem. Código inexistente ou de outro evento exibe “Ingresso inválido para este evento”. Evento cancelado exibe “Evento cancelado”. Ingresso sem confirmação exibe “Ingresso não confirmado”. Ingresso já usado exibe “Ingresso já utilizado”. Nos demais casos, registra o check-in e exibe “Entrada liberada”. Evento cancelado pode exibir “Evento cancelado” no lugar do formulário. | UI-CHECKIN-01 |
| AC-F07-02 | O proprietário pode cancelar um evento publicado pela página de gestão. O evento sai da vitrine e da lista de parceiros, recusa novas compras e não pode ser editado nem republicado. O prazo e os estados finais dos ingressos seguem AC-F04-05. | E2E-CANCELAMENTO-01 |
| AC-F07-03 | O painel da página de gestão agrega ambos os canais. Confirmados inclui os confirmados com check-in. Pendentes conta os pendentes. Check-ins conta apenas confirmados com check-in registrado. Vagas disponíveis segue R05. Receita soma o preço de compra dos confirmados. Estornados conta os estornados. Ingressos estornados ou cancelados não geram receita. | UI-PAINEL-01 |
| XF-08 | A URL própria do evento disponibiliza check-in, painel e cancelamento apenas ao proprietário. Um código válido de outro evento é rejeitado no check-in. | UI-CHECKIN-01 |
| XF-09 | Ingressos da reserva compartilhada aparecem no painel e podem passar pelo check-in. O cancelamento estorna confirmados, cancela pendentes e neutraliza respostas tardias do gateway. | UI-CHECKIN-01, E2E-CANCELAMENTO-01, UI-PAINEL-01 |

## Interface

**Modo de verificação.** Use um navegador e registre o texto, as ações e o resultado observado.

### `UI-CHECKIN-01`

- **Dado** eventos de A e B com códigos confirmado, recusado, já usado e de outro evento.
- **Quando** como A, abrir a URL e testar código desconhecido, código de outro evento, pendente ou recusado, confirmado e repetição; depois cancelar e testar a regra de evento cancelado Repetir os acessos à página e às ações como B, participante e visitante.
- **Então** a página traduz cada situação exatamente na ordem de R10, registra apenas o primeiro check-in válido e a área de A fica inacessível aos demais perfis.

### `UI-PAINEL-01`

- **Dado** evento de lotação quatro, com dois confirmados de R$ 100,00 por canais diferentes, um confirmado de R$ 150,00 e um pendente.
- **Quando** consultar o painel, fazer um check-in, verificar e então cancelar antes da resposta lenta.
- **Então** antes do cancelamento há três confirmados, um pendente, zero vagas, R$ 350,00 e zero estornados; check-in passa de zero a um sem mudar receita; após cancelamento ficam três estornados e zero nos demais indicadores.

## Ponta a ponta

**Modo de verificação.** Exercite as superfícies envolvidas no mesmo ambiente e registre a sequência e o estado final.

### `E2E-CANCELAMENTO-01`

- **Dado** evento publicado de A com confirmado e compra lenta pendente.
- **Quando** cancelar pela gestão, consultar vitrine e disponibilidade da reserva, tentar editar e publicar e verificar os ingressos após a resposta tardia.
- **Então** o evento some da vitrine e da projeção pública, recusa compras e alterações, e em até dez segundos os ingressos ficam estornado e cancelado sem reversão posterior.
