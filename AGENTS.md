# Instruções do projeto

## Fluxo de trabalho com Git

- Antes de iniciar uma tarefa, execute git status.
- Verifique a branch atual.
- Nunca desenvolva diretamente na branch main.
- Atualize a main antes de criar uma nova branch.
- Crie uma branch específica para cada tarefa.
- Utilize nomes de branches descritivos.

## Padrão de branches

- feature/nome-da-funcionalidade
- fix/nome-da-correcao
- refactor/nome-da-alteracao
- docs/nome-da-documentacao

## Commits

- Utilize o padrão Conventional Commits.
- Faça commits pequenos e objetivos.
- Revise o git diff antes de realizar commits.
- Não inclua arquivos alheios à tarefa.
- Execute os testes e o lint antes do commit.

## Segurança

- Nunca versione senhas, tokens ou credenciais.
- Nunca execute git push --force.
- Nunca execute git reset --hard sem autorização.
- Não descarte alterações realizadas pelo usuário.
- Não altere o histórico de commits publicados.

## Pull Requests

- Solicite autorização antes de executar push.
- Crie Pull Requests utilizando o GitHub CLI.
- Descreva as alterações e os testes executados.
- Nunca aprove ou realize merge do próprio PR.
- Aguarde a revisão humana antes do merge na main.

## Finalização

- Informe os arquivos modificados.
- Informe os testes executados e seus resultados.
- Informe a branch e os commits realizados.
- Informe eventuais pendências ou riscos.


## Desenvolvimento orientado por especificações

- Consulte `docs/PRD.md` para o escopo, as dependências, as ondas e os critérios de aceite.
- Consulte `docs/prd_progress.json` para o estado por funcionalidade e o relatório de avaliação mais recente.
- Use as skills Codex em `.agents/skills/` para escrever o PRD e os contratos, implementar as funcionalidades e avaliar cada contrato com um agente independente.
- Registre o andamento ao concluir cada etapa e aguarde autorização antes de iniciar a próxima.
- Escreva documentação, especificações, planos, contratos, relatórios, instruções das skills e textos da interface em português do Brasil. Preserve os nomes técnicos, os identificadores e os valores públicos exigidos pelos contratos.

## Comandos do ambiente

- `./scripts/up.sh` sobe a aplicação, aplica migrações e roda a carga inicial.
- `./scripts/seed.sh` repete a carga inicial.
- `./scripts/gates.sh` roda lint, compilação e testes automatizados em um projeto Compose isolado.
- `./scripts/down.sh` derruba os serviços e mantém o volume local.
- Use a seção [Artefatos do README](README.md#artefatos) para navegar pela documentação e pelos contratos.
