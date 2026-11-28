---
name: implement-and-evaluate
description: Coordena implementação, avaliação independente do contrato e correções de uma funcionalidade aprovada.
---

# Implementação e avaliação

Adaptada da skill Implement and Evaluate do VideoMax. Use o [modelo de diário](references/journal-template.md) para o histórico da execução.

1. Confirme a funcionalidade, a entrega das dependências, a branch, a etapa autorizada e a árvore de trabalho. Atribua a primeira implementação a `$implement-feature`.
2. Abra um agente Codex independente com `fork_turns="none"` para executar `$evaluator` no SHA resultante. Forneça caminhos e requisitos do ambiente. A conversa da implementação fica fora do contexto da avaliação. Faça um commit separado para o novo relatório.
3. Em caso de falha, use `$fix-runner` e execute uma nova avaliação em contexto independente no SHA resultante. Pare se houver bloqueio externo ou avaliações repetidas sem avanço e informe as evidências.
4. Mantenha o progresso, o caminho do último relatório e o diário consistentes. Use `implementing`, `implemented`, `done` ou `fail` conforme o estado observado. Quem coordena a onda conduz a integração e solicita autorização antes do push. Aguarde revisão humana antes do merge.
