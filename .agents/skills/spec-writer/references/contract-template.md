# Modelo de contrato de comportamento

Estrutura adaptada do VideoMax. Grave o contrato em `docs/FNN-nome-da-funcionalidade/contract.md`. Descreva o comportamento observado e mantenha as tarefas internas de implementação na especificação e no plano.

## Estrutura do documento

1. Título `# Contrato de <funcionalidade>` e a nota em itálico `*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*`.
2. Seção `## Pré-requisitos`.
3. Seção opcional `## Verificações de qualidade`, com o nome, o comando e o que cada verificação cobre.
4. Seção `## Mapa de cobertura` com cada identificador de critério, o texto correspondente do PRD e um ou mais itens do contrato.
5. Seções por superfície observável, com uma linha `Modo de verificação` e itens agrupados por capacidade.

## Pré-requisitos

Use somente as subseções aplicáveis, na ordem abaixo.

| Subseção | Conteúdo |
| --- | --- |
| Serviços em execução | Aplicações, banco, processos assíncronos ou endpoints de saúde necessários. |
| Estado persistente | Contas, eventos e outros registros declarados pelo estado esperado. |
| Entradas estáticas | Arquivos e dados de teste externos ao estado persistente. |
| Configuração | Modos, portas, parâmetros e credenciais de demonstração. |
| Dependências externas | Serviços ou substitutos exigidos para exercitar o comportamento. |

A preparação de cada item deve ser possível com a funcionalidade e suas dependências transitivas. Para exercitar antecipadamente um comportamento que depois terá outro consumidor, declare um substituto local ou uma entrada de teste que reproduza a interface. Declare a origem dos dados de teste, reutilize as convenções do repositório e indique os itens que usam cada pré-requisito. Uma condição comum pode ficar no início de um grupo quando se aplica a todos os itens da seção.

## Superfícies

| Superfície | Observação |
| --- | --- |
| Serviço | Comportamento de interface usada por outra funcionalidade. |
| API HTTP | Código HTTP, cabeçalhos e corpo. |
| Linha de comando | Código de saída, saída do comando e efeito observável. |
| Processamento assíncrono | Mudança de estado e resultado observável dentro do prazo. |
| Evento | Mensagem publicada ou consequência observável para um consumidor. |
| Interface | Elemento, texto, estado ou navegação em navegador. |
| Ponta a ponta | Interação que atravessa superfícies, processos ou funcionalidades. |

## Formato dos itens

Use identificadores estáveis como `API-COMPRA-01` e `UI-INGRESSOS-01`. Cada item deve ter um identificador, uma condição inicial, uma ação e um conjunto pequeno de resultados mensuráveis. Use notas para detalhes necessários, como o prazo ou a forma de preparar a simultaneidade. Evite itens restritos a métodos privados e afirmações como “o teste passa”.

### Exemplo de item no contrato de reserva

#### `API-COMPRA-01` · Compra aceita

- **Dado** um evento publicado com uma vaga, configuração simulada e uma chave de parceiro válida.
- **Quando** o parceiro envia a compra com e-mail válido e cartão com final `0001`.
- **Então** a API responde com HTTP 202.
- **Então** o corpo contém `ticketId`, `code` e `status` igual a `pending`.

## Validação antes de salvar

- Confira se todos os critérios atribuídos ao contrato, inclusive os de integração, aparecem no mapa e se cada item referenciado existe.
- Confira se os pré-requisitos podem ser fornecidos pela funcionalidade ou pelas suas dependências e se todos os dados usados foram declarados.
- Confira se os resultados podem ser observados na superfície declarada e se cada prazo, erro e estado tem uma verificação objetiva.
- Se algum critério ficar descoberto, corrija a cobertura antes de gravar a especificação, o plano e o contrato.
