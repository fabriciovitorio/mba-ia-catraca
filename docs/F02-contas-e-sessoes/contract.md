# Contrato de Contas e sessões · F02

*Gerado pela skill spec-writer. A regeneração substitui edições manuais.*

## Pré-requisitos

Ambiente F01 saudável. Contas de demonstração documentadas. Usar um e-mail novo por execução de cadastro.

## Verificações de qualidade

Execute `./scripts/gates.sh` na revisão em avaliação. O comando deve terminar com código zero.

## Mapa de cobertura

| Critério | Comportamento do PRD | Itens |
| --- | --- | --- |
| AC-F02-01 | Um participante novo pode cadastrar nome, e-mail e senha, entrar e sair. As contas de organizador vêm da carga inicial e o cadastro público não permite atribuir esse perfil. | UI-CONTAS-01 |
| AC-F02-02 | A carga inicial oferece duas contas distintas de organizador e uma de participante. Depois do reinício, todas conseguem entrar com as credenciais documentadas. | E2E-SEED-01 |
| XF-01 | A subida de um clone limpo disponibiliza as três contas da carga inicial. O reinício preserva os acessos. | E2E-SEED-01 |

## Interface

**Modo de verificação.** Use um navegador e registre o texto, as ações e o resultado observado.

### `UI-CONTAS-01`

- **Dado** um visitante e um e-mail novo.
- **Quando** cadastrar nome, e-mail e senha, entrar, sair e repetir cadastro com tentativa de declarar perfil de organizador.
- **Então** o participante obtém sessão, sair invalida a sessão, e o cadastro público não cria organizador.

## Ponta a ponta

**Modo de verificação.** Exercite as superfícies envolvidas no mesmo ambiente e registre a sequência e o estado final.

### `E2E-SEED-01`

- **Dado** um clone isolado com os comandos de F01.
- **Quando** subir, entrar separadamente com as três contas, parar, subir e repetir.
- **Então** dois organizadores distintos e um participante entram antes e depois do reinício com as credenciais documentadas.
