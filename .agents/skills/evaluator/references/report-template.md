# Modelo de relatório de avaliação independente

Estrutura adaptada do VideoMax. Crie um novo arquivo `eval-report-<data-hora-UTC>.md` para cada execução. Preserve os arquivos já registrados em commits.

## Cabeçalho obrigatório

| Campo | Valor |
| --- | --- |
| Funcionalidade | Identificador e nome do PRD |
| Data da avaliação | Data e hora em UTC |
| Commit avaliado | SHA completo |
| Branch | Branch ou HEAD destacado |
| Ferramenta | Ferramenta usada na avaliação |
| Modelo | Identificador efetivo do modelo |
| Resultado | Aprovado, reprovado ou bloqueado, com totais por veredito |

## Preparação

Descreva a instância isolada, a configuração usada, os comandos de subida e os pré-requisitos verificados. Cite a origem dos dados e dos arquivos de teste. Registre limitações, substituições de ambiente e o comando de encerramento.

## Verificações de qualidade

| Verificação | Comando | Resultado | Evidência |
| --- | --- | --- | --- |
| Nome | Comando executado | Código de saída ou motivo do bloqueio | Trecho relevante da saída |

## Mapa de cobertura

| Critério do PRD | Itens do contrato | Veredito |
| --- | --- | --- |
| Identificador e texto | Identificadores | Verificado, reprovado ou indeterminado |

## Itens do contrato

Agrupe por superfície e inclua, para cada item, identificador e título, veredito, estado de teste, comando ou ação, resultado esperado, resultado observado e evidência concreta. Para itens não executados, registre o motivo. Um critério só fica verificado quando seus itens obrigatórios passam.

## Encerramento

Registre o resultado da parada, pendências e motivo de eventual interrupção. Mantenha as evidências reproduzíveis e remova tokens, senhas e dados privados antes de gravar o relatório.
