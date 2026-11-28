# Validação final do Catraca

A validação foi executada em 28 de novembro de 2026 em um clone limpo do repositório público, na `main` no commit `5823dcd068ae9d9c1056edc2d11dcf947a8b115c`. O ambiente Docker usou projeto, porta e volume isolados. Foram usados HTTP, sessões com cookies e os formulários reais do produto. Os relatórios independentes de F05 e F07 também registram testes no Chromium.

| Passos do fluxo | Resultado |
| --- | --- |
| 1–4 · Subida, rascunho e publicação | Subida saudável com as três contas iniciais. O rascunho ficou oculto, a criação com data passada retornou 422 e o evento publicado apareceu na vitrine e na API com duas vagas e preço de 10.000 centavos. |
| 5–8 · Compras e liberação de vaga | Cadastro, compra pela vitrine e transição de pendente para confirmado em até cinco segundos. A compra lenta do parceiro ocupou a segunda vaga. Uma tentativa adicional retornou 409, e a vitrine exibiu “Ingressos esgotados”. Após a recusa, a vaga foi liberada. |
| 9–11 · Edição, receita, check-in e acesso | Reduzir a lotação abaixo da ocupação retornou 422. O painel exibiu três confirmados, zero vagas e receita de R$ 350,00. O check-in distinguiu entrada liberada, código já utilizado, não confirmado e inválido. Outro organizador, um participante e um visitante não receberam dados protegidos. |
| 12–14 · Cancelamento | O evento saiu das listagens, recusou novas compras e bloqueou edição e republicação. O ingresso pago ficou estornado e o pendente ficou cancelado em até dez segundos. A resposta tardia preservou os estados. O painel mostrou um estornado, zero vagas e receita de R$ 0,00. |
| 15 · Compras simultâneas | Em cada um de dois eventos novos com cinco vagas, 30 requisições simultâneas produziram cinco respostas 202 e 25 respostas 409. Cada painel chegou a cinco confirmados e zero vagas em até dez segundos. |
| 16 · Contrato de erros | As três rotas retornaram 401 com chave ausente ou incorreta. Cartão inválido retornou 422, e ingresso inexistente retornou 404, com os códigos do contrato. |
| 17 · Gates, encerramento e reinício | Carga inicial repetida com sucesso. Lint, TypeScript e 13 de 13 testes aprovados. Depois da parada, a porta recusou a conexão e nenhum contêiner do projeto ficou ativo. A nova subida manteve as três contas utilizáveis. |
| 18 · Artefatos | Sete funcionalidades concluídas no progresso, com contrato, plano, especificação e relatório aprovado. Os nove critérios de integração estão nos contratos. Cada relatório aparece em um único commit. Os PRs paralelos foram mesclados e estão ligados no README. |

## Evidência de paralelismo

Os horários locais abaixo correspondem ao início e ao último commit de implementação ou teste de cada funcionalidade, antes dos commits de relatório. Ambos os intervalos se sobrepõem.

| Funcionalidade | Primeiro commit | Último commit de implementação ou teste |
| --- | --- | --- |
| [F05 · PR #5](https://github.com/fabriciovitorio/mba-ia-catraca/pull/5/commits) | `b989c5c` às 18:10:51 | `b8dabe0` às 18:11:55 |
| [F06 · PR #6](https://github.com/fabriciovitorio/mba-ia-catraca/pull/6/commits) | `96cbf43` às 18:11:14 | `7ea5ec1` às 18:12:18 |
