---
name: prd-writer
description: Transforma requisitos de produto ou revisão de escopo em PRD, grafo de dependências, ondas, critérios de aceite e arquivo de progresso.
---

# Redação do PRD

Adaptada da skill PRD Writer do VideoMax.

1. Leia o brief, as instruções do projeto e os artefatos existentes. Resuma o produto, os perfis e o escopo. Faça uma pergunta por vez sobre lacunas relevantes e confirme premissas com impacto antes de gravar.
2. Escreva `docs/PRD.md` em português do Brasil com resumo executivo, problema e oportunidade, público-alvo, objetivos, histórias de usuário, funcionalidades, fora de escopo, grafo de dependências e critérios de aceite. Atribua identificadores sequenciais estáveis, como `F01` e `F02`. Declare o que cada funcionalidade fornece e consome. Identifique quem responde pelos comportamentos e pelas interfaces compartilhadas.
3. Monte um grafo dirigido acíclico e organize a execução em ondas. Cada funcionalidade fica uma onda após sua dependência mais tardia, ou na primeira onda quando não tiver dependências. Inclua pelo menos uma onda com duas funcionalidades independentes. Use identificadores estáveis para os critérios e atribua cada verificação de integração ao contrato de quem consome a interface.
4. Valide que cada regra e entregável tem critério observável, cada dependência tem critério de integração e a tabela, o grafo e as ondas concordam.
5. Grave `docs/prd_progress.json` com `schema_version`, `prd_path`, `generated_at` e `features` indexadas pelo identificador do PRD. Copie nome, prioridade, onda e dependências para `name`, `priority`, `wave` e `dependencies`. Inicialize `status` como `pending`, `cycles` como zero, `updated_at` com data UTC e `failure_reason`, `report_path`, `started_at` e `completed_at` com `null`. Preserve o histórico ao regenerar e marque identificadores removidos como `removed`. Releia os arquivos e verifique a consistência.
6. Informe artefatos e decisões. Aguarde a autorização para iniciar a especificação.
