---
name: implement-wave
description: Coordena uma onda aprovada do PRD com agentes Codex em árvores de trabalho Git isoladas e registra evidências de paralelismo e integração por PR.
---

# Implementação de uma onda

Adaptação para Codex da skill `implement-and-evaluate-tmux` do VideoMax.

1. Identifique a onda e confirme a integração das dependências. Revise os contratos, combine as interfaces e atribua responsáveis pelos arquivos compartilhados. Prepare uma branch e uma árvore de trabalho por funcionalidade a partir da mesma base verificada, com nomes de projeto Compose e portas locais independentes.
2. Delegue `$implement-and-evaluate` a agentes Codex separados, respeitando o limite de agentes ativos. Execute pelo menos duas funcionalidades simultaneamente na onda designada. Registre os SHAs e horários do primeiro e do último commit de implementação de cada uma. Use avaliadores independentes com contexto vazio.
3. Consolide o progresso em um único ponto para evitar gravações simultâneas. Confira os contratos e a sobreposição dos intervalos de commits. Com autorização específica, faça push e abra os PRs pelo GitHub CLI. Registre os links e aguarde a revisão e o merge humanos.
4. Após a integração, exercite na `main` os critérios entre funcionalidades. Informe verificações, evidências, PRs e pendências. Aguarde autorização antes da próxima onda.
