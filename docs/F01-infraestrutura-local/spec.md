# Especificação técnica · F01 · Infraestrutura local

[PRD](../PRD.md) · Dependências diretas: Nenhuma.

## Visão técnica

Base local reproduzível com Node.js 24 LTS, TypeScript estrito, Fastify 5, HTML renderizado no servidor e PostgreSQL 17 via `pg`, todos os serviços em contêiner. Uma aplicação modular atende web e API na mesma origem, reduzindo componentes e portas. Fixar imagens, dependências e lockfile no harness.

## Arquitetura e componentes

Compose com `db`, serviço de migração e carga inicial de execução única, e `app`. Aplicação só fica pronta após banco saudável e preparação concluída. F04 acrescenta o serviço `worker` usando a mesma imagem. Cada árvore de trabalho usa nome de projeto e porta externa próprios. O banco fica na rede interna.

## Interfaces e configuração

`./scripts/up.sh`, `./scripts/down.sh`, `./scripts/gates.sh` e `./scripts/seed.sh`. Porta padrão 3000; sobrescrita por `CATRACA_PORT`. `GET /health` retorna 200 quando a aplicação consulta o banco. `down` inclui remoção de órfãos e preserva volume. `$WEB` e `$API` usam a mesma URL. Configuração padrão seleciona o gateway simulado. Credenciais de demonstração são públicas e exclusivas do ambiente local.

## Dados e testes

Migrações SQL numeradas, controle das migrações aplicadas e execução transacional. A carga inicial fica disponível a F02 e pode ser repetida. Os gates compilam, aplicam lint e rodam testes unitários e de integração em banco isolado, encerrando seus recursos mesmo em falha. Testes de ciclo de vida usam volume e nomes exclusivos.
