---
name: evaluator
description: Verifica de forma independente cada item do contrato e registra evidências para o commit exato em um relatório com data e hora.
---

# Avaliação independente

Adaptada da skill Evaluator do VideoMax. Use os [padrões de verificação](references/assertion-patterns.md) e o [modelo de relatório](references/report-template.md).

Execute em um novo agente Codex com contexto de conversa vazio ou em outra sessão independente. Receba apenas a árvore de trabalho, o SHA avaliado, os caminhos dos documentos e as instruções de ambiente. Confirme HEAD e a árvore de trabalho limpa antes da execução. Isole o estado e suba o projeto pelos comandos documentados. Verifique os pré-requisitos e as verificações de qualidade. Exercite cada item na superfície definida no contrato e registre evidências concretas. Itens não exercitados ficam bloqueados ou omitidos, com motivo. O contrato só é aprovado se todos os itens passarem.

Grave um novo `eval-report-<data-hora-UTC>.md` em português na pasta da funcionalidade. Inclua data, SHA completo, ferramenta, modelo, veredito e evidência por item e a conclusão por critério do mapa de cobertura. Se o identificador real do modelo estiver indisponível, solicite-o a quem coordena. Derrube o ambiente de avaliação e devolva o caminho do relatório e o resumo. Preserve os relatórios anteriores e encaminhe os defeitos sem corrigir a implementação durante a avaliação.
