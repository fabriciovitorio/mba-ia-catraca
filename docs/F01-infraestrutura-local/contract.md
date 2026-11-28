# Contrato de Infraestrutura local · F01

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

Clone limpo e Docker com Compose. Instância isolada para a verificação de portas e contêineres.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F01-01 | Um comando documentado sobe um clone limpo, executa as migrações e chama a carga inicial antes de disponibilizar o produto. Reexecutar a carga inicial funciona sem duplicar dados. F02 fornece as contas de demonstração e verifica sua presença após a subida. | CLI-AMBIENTE-01 |
| AC-F01-02 | O comando de parada encerra todos os serviços iniciados. As portas param de responder, nenhum contêiner do projeto continua executando e a subida seguinte funciona. | CLI-AMBIENTE-02 |
| AC-F01-03 | Um comando documentado executa testes automatizados e passa na `main`. O AGENTS.md da raiz lista os comandos, as regras de trabalho e o mapa dos artefatos. | CLI-GATES-01 |
| AC-F01-04 | O ambiente padrão usa a configuração simulada de pagamentos, sem credenciais reais de gateway. | CLI-GATEWAY-01 |

## Linha de comando

**Modo de verificação.** Execute os comandos documentados e capture saída, código de retorno e estado dos serviços.

### `CLI-AMBIENTE-01`

- **Dado** um clone limpo.
- **Quando** rodar `./scripts/up.sh` e depois `./scripts/seed.sh` duas vezes.
- **Então** a aplicação responde em `/health`, a preparação termina e as duas cargas saem com zero sem aumentar os dados de demonstração existentes.

### `CLI-AMBIENTE-02`

- **Dado** o projeto em execução.
- **Quando** rodar `./scripts/down.sh`, consultar a porta e `docker compose ps --status running`, e subir de novo.
- **Então** a porta deixa de responder, nenhum contêiner do projeto fica ativo e a nova subida fica saudável.

### `CLI-GATES-01`

- **Dado** a revisão candidata e a documentação da raiz.
- **Quando** rodar `./scripts/gates.sh` e consultar `AGENTS.md`.
- **Então** o comando sai com zero e executa verificações e testes automatizados; o arquivo lista comandos, regras e artefatos; repetir sobre `main` integrada na entrega.

### `CLI-GATEWAY-01`

- **Dado** um clone sem credenciais de pagamento.
- **Quando** subir com a configuração padrão e verificar o modo efetivo sem expor o ambiente completo.
- **Então** a configuração seleciona o simulador e nenhum segredo real é exigido; o processamento em si é exercitado em F04.
