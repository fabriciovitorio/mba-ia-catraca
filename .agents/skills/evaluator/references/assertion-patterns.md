# Padrões de verificação

Referência adaptada do VideoMax. Observe o comportamento pela superfície indicada no contrato. Empregue um comando verificável, capture a evidência relevante e registre o valor esperado, o observado e o veredito. Use dados isolados e retire credenciais das evidências.

| Superfície | Como observar |
| --- | --- |
| HTTP | Capture método, caminho, código de resposta e corpo. Compare tipos, campos, valores e cabeçalhos com o contrato. Valide o envelope de erro e a prioridade de validação com um caso que combine entradas inválidas. |
| Persistência | Consulte apenas o estado necessário. Registre quantidade, valores ou ausência de registros vinculados ao identificador da execução. |
| Arquivos | Verifique o caminho, a existência, a ausência ou o tamanho. Se o caminho vier de outra superfície, registre como foi obtido. |
| Interface | Abra um navegador, execute a ação e confirme texto, presença ou ausência de elemento, URL, atualização dinâmica ou requisição. Salve uma captura quando contribuir para a evidência. |
| Serviço | Execute a interface pública usada por outro módulo e registre entrada, saída ou resultado de erro. |
| Linha de comando | Capture o código de saída e a saída relevante. Confirme o efeito no ambiente quando ele fizer parte do critério. |
| Tarefa assíncrona | Registre o estado inicial e o instante do disparo. Consulte até o limite previsto, registre as transições e compare o tempo observado com o prazo. |
| Integração | Reutilize o mesmo identificador de evento ou ingresso ao observar superfícies diferentes. Registre como o valor produzido em uma delas chegou à outra. |

## Casos de verificação do Catraca

- **Concorrência.** Suba dois eventos com o mesmo limite e IDs distintos. Para cada evento, dispare todas as compras simultaneamente, registre a distribuição dos códigos HTTP e confira o estado dos ingressos e a disponibilidade.
- **Resposta tardia.** Crie uma compra com atraso longo, cancele o evento antes da resposta e observe o ingresso antes e depois do prazo do simulador.
- **Isolamento de contas.** Acesse uma URL de gestão já conhecida com identidades distintas e capture o comportamento da interface e a ausência de dados protegidos.
- **Ciclo de ambiente.** Confira a disponibilidade após a subida, os contêineres e as portas após a parada e a repetição da carga inicial depois do reinício.

Um item sem evidência suficiente fica bloqueado ou omitido com justificativa. Um teste de implementação aprovado não substitui a observação exigida pelo contrato.
