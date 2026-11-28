---
name: spec-writer
description: Gera em português a especificação técnica, o plano em etapas e o contrato verificável de uma funcionalidade ou onda aprovada do PRD.
---

# Redação de especificações

Adaptada da skill Spec Writer do VideoMax. Leia o [modelo de especificação e plano](references/feature-template.md) e o [modelo de contrato](references/contract-template.md).

1. Identifique as funcionalidades e suas dependências diretas e transitivas no PRD e no progresso. Inspecione as interfaces entregues pelas dependências e o código relevante. Consulte o usuário sobre decisões com impacto ainda em aberto e registre as premissas acordadas.
2. Escreva `spec.md` com escopo, arquitetura, responsabilidades, interfaces, dados e estratégia de testes. Escreva `plan.md` com etapas numeradas, entregas e verificações. Grave os dois arquivos junto a `contract.md` em `docs/FNN-nome-da-funcionalidade/`.
3. Comece o contrato de comportamento com os pré-requisitos. Inclua as verificações de qualidade aplicáveis e um mapa de cobertura que associe cada critério atribuído a itens observáveis no formato Dado/Quando/Então com identificadores únicos. Use estados que a funcionalidade e suas dependências possam prover. Declare dados de teste quando necessários.
4. Confira se quem fornece e quem consome concordam sobre cada interface. Exercite a integração onde os dois lados estiverem disponíveis. Antes de salvar, verifique se os três arquivos concordam e se o contrato cobre todos os critérios atribuídos. Informe qualquer conflito de escopo antes de implementar.
