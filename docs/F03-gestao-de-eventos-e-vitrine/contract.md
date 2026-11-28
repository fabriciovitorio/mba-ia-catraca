# Contrato de Gestão de eventos e vitrine · F03

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

Ambiente com F01 e F02. Contas A, B e participante. Eventos de teste criados via gestão com data pelo menos um dia no futuro.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F03-01 | A criação e a edição exigem nome, data e hora futuras, local, lotação inteira de pelo menos uma vaga e preço positivo em reais. Uma data de início no passado é rejeitada. | UI-EVENTO-01 |
| AC-F03-02 | Um evento novo é rascunho e fica fora da vitrine. Ao ser publicado, aparece na vitrine. Cada evento tem uma URL própria de gestão que permite editar e publicar. F07 acrescenta as operações de gestão. | UI-EVENTO-02 |
| AC-F03-03 | O organizador B não pode ver nem operar um evento de A pela lista, por URL direta ou por operações que alterem o evento. Participantes e visitantes sem sessão não acessam a área de organizador. Respostas a acessos restritos não revelam dados do evento. | E2E-PROPRIEDADE-01 |
| XF-02 | O organizador A cria um evento. O organizador B, um participante e um visitante sem sessão não recebem os dados de gestão pela URL. | E2E-PROPRIEDADE-01 |

## Interface

**Modo de verificação.** Use um navegador e registre o texto, as ações e o resultado observado.

### `UI-EVENTO-01`

- **Dado** um organizador autenticado.
- **Quando** tentar criar e editar com data passada, lotação fracionária ou abaixo de um, preço zero e campos faltando; repetir com dados válidos.
- **Então** as tentativas inválidas são rejeitadas e apenas o formulário válido persiste.

### `UI-EVENTO-02`

- **Dado** um evento novo criado por A.
- **Quando** consultar a vitrine e abrir a URL de gestão, publicar e consultar a vitrine novamente.
- **Então** a URL abre para A, o rascunho fica ausente e a publicação aparece na vitrine.

## Ponta a ponta

**Modo de verificação.** Exercite as superfícies envolvidas no mesmo ambiente e registre a sequência e o estado final.

### `E2E-PROPRIEDADE-01`

- **Dado** um evento de A e sua URL conhecida.
- **Quando** como B, participante e visitante, acessar lista, URL e tentativas de edição/publicação.
- **Então** nenhum outro perfil recebe dados protegidos ou altera o evento.
