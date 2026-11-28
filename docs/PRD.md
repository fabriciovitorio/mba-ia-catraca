# Catraca

## 1. Resumo executivo

O Catraca é uma plataforma local de eventos e ingressos. Visitantes consultam eventos publicados, participantes compram ingressos individuais, parceiros vendem pela API e organizadores gerenciam os próprios eventos. Os dois canais compartilham lotação, resultados do pagamento, check-in, cancelamento e indicadores.

## 2. Problema e oportunidade

O organizador precisa acompanhar em um só lugar os ingressos vendidos na vitrine e por parceiros. Um pagamento pendente precisa ocupar uma vaga imediatamente, e o cancelamento do evento precisa continuar valendo após uma resposta tardia do gateway. O Catraca unifica o ciclo de vida dos ingressos e oferece uma página de gestão por evento.

## 3. Público-alvo

| Perfil | Uso |
| --- | --- |
| Visitante | Consulta os eventos na vitrine sem entrar na conta. |
| Participante | Cadastra nome, e-mail e senha, entra, sai, compra e consulta os próprios ingressos. |
| Organizador | Entra com uma conta da carga inicial e gerencia seus eventos. |
| Sistema parceiro | Lista eventos, compra e consulta ingressos com a chave de API documentada. |

## 4. Objetivos

- Verificar todas as regras de R01 a R13 e as três rotas fixas de parceiros.
- Aceitar exatamente cinco de 30 compras simultâneas em cada um de dois eventos com cinco vagas.
- Aplicar resultados rápidos do simulador em até cinco segundos e atualizar os ingressos em até dez segundos após o cancelamento do evento.
- Demonstrar subida, parada e reinício a partir de clone limpo e concluir uma onda paralela com intervalos de commits sobrepostos nos PRs mesclados.

## 5. Histórias de usuário

| Funcionalidade | História |
| --- | --- |
| F01 | Como avaliador, posso subir um clone com a carga inicial, rodar as verificações e parar todos os serviços com os comandos documentados. |
| F02 | Como participante, posso criar uma conta, entrar e sair. Como organizador, posso acessar minha área com as credenciais da carga inicial. |
| F03 | Como organizador, posso criar, editar, publicar e acessar diretamente a página de gestão de cada evento. Como visitante, posso consultar eventos públicos. |
| F04 | Como comprador, minha compra ocupa uma vaga enquanto o gateway processa o pagamento. |
| F05 | Como participante, posso comprar pela vitrine e ver o evento, o status e o código dos meus ingressos. |
| F06 | Como parceiro, posso listar eventos, comprar e consultar ingressos pela API. |
| F07 | Como organizador, posso fazer check-in, acompanhar indicadores e cancelar definitivamente meu evento. |

## 6. Funcionalidades

| ID | Funcionalidade | Fornece | Consome |
| --- | --- | --- | --- |
| F01 | Infraestrutura local | Subida reproduzível, parada, migrações, comando de carga inicial, verificações de saúde e de qualidade. | Nenhuma dependência. |
| F02 | Contas e sessões | Cadastro de participante, entrada, saída, identidade da sessão e verificação de perfil. Carga inicial com organizador A, organizador B e participante. | Ambiente e comando de carga inicial de F01. |
| F03 | Gestão de eventos e vitrine | Ciclo de vida, propriedade e validações básicas de eventos, consulta pública e URL estável de gestão. | Identidade e perfil de organizador de F02. |
| F04 | Ingressos e pagamentos | Reserva compartilhada, controle de lotação, vagas disponíveis, preço da compra, transições do gateway, consulta por identificador, código ou participante, e operação atômica de cancelamento e atualização dos ingressos para F07. | Dados, propriedade e ciclo de vida dos eventos de F03. |
| F05 | Compra pela vitrine e meus ingressos | Compra pelo participante, aviso de lotação esgotada e lista de ingressos pessoais. | Identidade de participante de F02. Reserva, disponibilidade e consulta por participante de F04. |
| F06 | API de parceiros | Validação da chave, três rotas públicas fixas, segundo canal de venda e consulta de ingressos dos dois canais. | Dados públicos dos eventos de F03. Reserva, disponibilidade e consulta de ingressos de F04. |
| F07 | Operações do organizador | Check-in com ordem definida de verificações, ação de cancelamento e painel na página de gestão. | Rota e autorização do proprietário de F03. Estados, códigos, preços, disponibilidade e cancelamento atômico de F04. |

F04 controla as operações que afetam a lotação e as transições de pagamento. A edição de F03 deve usar o mesmo controle a partir da integração de F04. O cancelamento e o processamento da resposta do gateway devem coordenar o acesso ao mesmo estado, impedindo que um resultado tardio reverta um cancelamento. F05 e F06 podem avançar em paralelo usando a mesma operação de reserva de F04.

Os rótulos da interface são `pendente`, `confirmado`, `recusado`, `cancelado` e `estornado`. Na API, os valores correspondentes são `pending`, `confirmed`, `declined`, `cancelled` e `refunded`. O check-in é registrado separadamente no campo booleano `checkedIn`.

## 7. Fora de escopo

Implantação e ambientes além do local, gateway real, e-mail e notificações, aplicativo móvel e avaliação visual, cadastro de organizador pelo produto, múltiplos ingressos por compra, mapa de assentos, cancelamento ou transferência pelo participante, atualizações em tempo real e exigência de fuso horário fixo. Recarregar a página é suficiente para consultar novos status e indicadores.

## 8. Grafo de dependências

As setas vão de quem fornece para quem consome.

```mermaid
graph TD
  F01 --> F02
  F02 --> F03
  F03 --> F04
  F02 --> F05
  F04 --> F05
  F03 --> F06
  F04 --> F06
  F03 --> F07
  F04 --> F07
```

| ID | Funcionalidade | Dependências | Onda | Prioridade |
| --- | --- | --- | --- | --- |
| F01 | Infraestrutura local | — | 1 | 1 |
| F02 | Contas e sessões | F01 | 2 | 1 |
| F03 | Gestão de eventos e vitrine | F02 | 3 | 1 |
| F04 | Ingressos e pagamentos | F03 | 4 | 1 |
| F05 | Compra pela vitrine e meus ingressos | F02, F04 | 5 | 1 |
| F06 | API de parceiros | F03, F04 | 5 | 1 |
| F07 | Operações do organizador | F03, F04 | 5 | 1 |

- A onda 1 prepara o ambiente e as verificações de qualidade.
- A onda 2 estabelece as identidades e carrega os perfis.
- A onda 3 entrega o ciclo de vida dos eventos e o catálogo público.
- A onda 4 entrega o núcleo compartilhado de ingressos e pagamentos.
- A onda 5 entrega as operações de participantes, parceiros e organizadores. F05 e F06 são a dupla paralela. Partem da mesma base com F04 integrada e definem antes as responsabilidades sobre módulos e rotas.

## 9. Critérios de aceite

### F01 · Infraestrutura local

- **AC-F01-01** Um comando documentado sobe um clone limpo, executa as migrações e chama a carga inicial antes de disponibilizar o produto. Reexecutar a carga inicial funciona sem duplicar dados. F02 fornece as contas de demonstração e verifica sua presença após a subida.
- **AC-F01-02** O comando de parada encerra todos os serviços iniciados. As portas param de responder, nenhum contêiner do projeto continua executando e a subida seguinte funciona.
- **AC-F01-03** Um comando documentado executa testes automatizados e passa na `main`. O AGENTS.md da raiz lista os comandos, as regras de trabalho e o mapa dos artefatos.
- **AC-F01-04** O ambiente padrão usa a configuração simulada de pagamentos, sem credenciais reais de gateway.

### F02 · Contas e sessões

- **AC-F02-01** Um participante novo pode cadastrar nome, e-mail e senha, entrar e sair. As contas de organizador vêm da carga inicial e o cadastro público não permite atribuir esse perfil.
- **AC-F02-02** A carga inicial oferece duas contas distintas de organizador e uma de participante. Depois do reinício, todas conseguem entrar com as credenciais documentadas.

### F03 · Gestão de eventos e vitrine

- **AC-F03-01 (R01)** A criação e a edição exigem nome, data e hora futuras, local, lotação inteira de pelo menos uma vaga e preço positivo em reais. Uma data de início no passado é rejeitada.
- **AC-F03-02 (R02, R04)** Um evento novo é rascunho e fica fora da vitrine. Ao ser publicado, aparece na vitrine. Cada evento tem uma URL própria de gestão que permite editar e publicar. F07 acrescenta as operações de gestão.
- **AC-F03-03 (R13)** O organizador B não pode ver nem operar um evento de A pela lista, por URL direta ou por operações que alterem o evento. Participantes e visitantes sem sessão não acessam a área de organizador. Respostas a acessos restritos não revelam dados do evento.

### F04 · Ingressos e pagamentos

- **AC-F04-01 (R02, R05, R06, R09)** Apenas eventos publicados e não cancelados aceitam compras. Uma compra válida cria um ingresso pendente com código único, ocupa uma vaga imediatamente e responde antes do processamento pelo gateway. A ocupação é a soma de pendentes e confirmados, inclusive confirmados com check-in. As vagas disponíveis correspondem à lotação menos a ocupação e são zero após o cancelamento.
- **AC-F04-02 (R07)** Em cada um de dois eventos distintos com lotação cinco, 30 reservas simultâneas produzem exatamente cinco compras aceitas e 25 resultados de lotação esgotada. A ocupação no banco nunca ultrapassa a lotação.
- **AC-F04-03 (R08)** Cartão com comprimento diferente de 16 dígitos ou com caractere que não seja dígito é rejeitado antes da criação do ingresso. O simulador aprova o final `0001` e recusa o final `0002` ou outro final desconhecido em 2–5 segundos. O final `0003` aprova e o final `0004` recusa em 30–40 segundos. A recusa libera a vaga.
- **AC-F04-04 (R03, R12)** A reserva registra o preço vigente na compra. A mudança de preço afeta as compras futuras. Reduzir a lotação abaixo da ocupação é rejeitado, e um aumento válido é aceito.
- **AC-F04-05 (R11)** O cancelamento torna o evento publicado indisponível de forma irreversível. Em até dez segundos, os confirmados passam a estornados e os pendentes a cancelados. Uma aprovação ou recusa tardia preserva esses estados finais.

### F05 · Compra pela vitrine e meus ingressos

- **AC-F05-01 (R06, R08, R09)** Um participante autenticado pode comprar um ingresso pela vitrine e ver o evento, o status em português e o código em “Meus ingressos”. Uma compra com final `0001` aparece pendente e depois confirmada em até cinco segundos. A lista mostra apenas as compras desse participante.
- **AC-F05-02 (R05, R07)** Enquanto pendentes e confirmados ocuparem todas as vagas, a vitrine exibe “Ingressos esgotados” no lugar da compra ou em resposta à tentativa. A recusa volta a liberar a vaga.

### F06 · API de parceiros

- **AC-F06-01** As três rotas exigem `X-Api-Key` com a chave de demonstração do README. Chave ausente ou inválida retorna HTTP 401 e `{"error":"unauthorized"}` antes das demais verificações.
- **AC-F06-02 (R02, R05)** `GET /api/partner/events` retorna 200 e uma lista de eventos publicados e não cancelados, com `id` textual, `name`, `startsAt` em formato ISO, `priceCents` inteiro e `availableSeats` inteiro.
- **AC-F06-03 (R06, R07)** `POST /api/partner/events/{eventId}/purchases` recebe JSON com `buyerEmail` e `cardNumber` de 16 dígitos. Após a chave, a ordem é corpo inválido (422 `{"error":"invalid_request"}`), evento inexistente, em rascunho ou cancelado (404 `{"error":"event_not_available"}`) e falta de vagas (409 `{"error":"sold_out"}`). Sucesso retorna 202 com `ticketId` textual, `code` único e `status:"pending"`. O ingresso do parceiro fica sem vínculo a uma conta de participante.
- **AC-F06-04 (R09)** `GET /api/partner/tickets/{ticketId}` retorna 200 para ingressos de qualquer canal, com `ticketId` textual, `code`, `eventId` textual, `status` da API e `checkedIn` booleano. Ingresso inexistente retorna 404 `{"error":"ticket_not_found"}`.
- **AC-F06-05 (R07)** Em duas rodadas sobre eventos novos com lotação cinco, 30 compras simultâneas pela API produzem exatamente cinco respostas 202 e 25 respostas 409 em cada rodada.

### F07 · Operações do organizador

- **AC-F07-01 (R04, R10, R13)** Na página de gestão, o check-in aplica a primeira condição verdadeira nesta ordem. Código inexistente ou de outro evento exibe “Ingresso inválido para este evento”. Evento cancelado exibe “Evento cancelado”. Ingresso sem confirmação exibe “Ingresso não confirmado”. Ingresso já usado exibe “Ingresso já utilizado”. Nos demais casos, registra o check-in e exibe “Entrada liberada”. Evento cancelado pode exibir “Evento cancelado” no lugar do formulário.
- **AC-F07-02 (R04, R11, R13)** O proprietário pode cancelar um evento publicado pela página de gestão. O evento sai da vitrine e da lista de parceiros, recusa novas compras e não pode ser editado nem republicado. O prazo e os estados finais dos ingressos seguem AC-F04-05.
- **AC-F07-03 (R04, R12, R13)** O painel da página de gestão agrega ambos os canais. Confirmados inclui os confirmados com check-in. Pendentes conta os pendentes. Check-ins conta apenas confirmados com check-in registrado. Vagas disponíveis segue R05. Receita soma o preço de compra dos confirmados. Estornados conta os estornados. Ingressos estornados ou cancelados não geram receita.

### Integração entre funcionalidades

| Critério | Dependência | Comportamento observável | Responsável pelo contrato |
| --- | --- | --- | --- |
| XF-01 | F01 → F02 | A subida de um clone limpo disponibiliza as três contas da carga inicial. O reinício preserva os acessos. | F02 |
| XF-02 | F02 → F03 | O organizador A cria um evento. O organizador B, um participante e um visitante sem sessão não recebem os dados de gestão pela URL. | F03 |
| XF-03 (R03, R05) | F03 → F04 | Rascunho recusa reservas e a publicação as permite. A edição rejeita reduzir a lotação abaixo da ocupação e preserva os preços das compras anteriores. | F04 |
| XF-04 | F02 → F05 | O participante recém-cadastrado pode comprar, sair, entrar de novo e ver apenas seus ingressos. | F05 |
| XF-05 (R05, R07) | F04 → F05 | A reserva pendente ocupa a última vaga da vitrine. A recusa simulada volta a disponibilizá-la para compra. | F05 |
| XF-06 (R02) | F03 → F06 | O rascunho fica fora da lista de parceiros e retorna 404 na compra. Publicar o evento mostra seu preço vigente na lista. | F06 |
| XF-07 (R05–R09) | F04 → F06 | As rotas de parceiros refletem a disponibilidade e o estado compartilhado dos ingressos. Pendentes ocupam vagas, recusas liberam vagas e compras simultâneas respeitam a lotação exata. | F06 |
| XF-08 (R04, R10, R13) | F03 → F07 | A URL própria do evento disponibiliza check-in, painel e cancelamento apenas ao proprietário. Um código válido de outro evento é rejeitado no check-in. | F07 |
| XF-09 (R10–R12) | F04 → F07 | Ingressos da reserva compartilhada aparecem no painel e podem passar pelo check-in. O cancelamento estorna confirmados, cancela pendentes e neutraliza respostas tardias do gateway. | F07 |

### Entrega integrada

- **REL-01** Na `main` integrada, execute todo o fluxo do avaliador do brief a partir de um clone limpo. Verifique que as vendas da API contam para lotação, check-in, cancelamento e painel da mesma forma que as da vitrine. Confira a API e a vitrine após um cancelamento, consulte pela API um ingresso da vitrine, reproduza a receita de R$ 350,00 com dois ingressos de R$ 100,00 e um de R$ 150,00 e repita a rajada da API. Cada evento novo da rajada deve terminar com cinco confirmados e zero vagas.
- **REL-02** Cada funcionalidade tem especificação, plano e contrato. Os contratos mapeiam todos os critérios da funcionalidade e os critérios de integração atribuídos na tabela. O relatório imutável mais recente de cada funcionalidade aprova todos os itens e inclui data, SHA avaliado, ferramenta, modelo e evidências. O arquivo de progresso registra todas como concluídas e aponta para os relatórios mais recentes.
- **REL-03** O repositório público no GitHub contém tudo na `main`. Os PRs da onda paralela estão mesclados e vinculados no README. Em cada par de PRs usado para comprovar o paralelismo, o primeiro commit de cada PR antecede o último commit do outro.
- **REL-04** O README documenta pré-requisitos, subida, parada, verificações, endereços web e da API, credenciais de demonstração, chave de parceiro, links dos artefatos e PRs e decisões sobre tecnologias, concorrência, pagamentos assíncronos e isolamento da avaliação.
