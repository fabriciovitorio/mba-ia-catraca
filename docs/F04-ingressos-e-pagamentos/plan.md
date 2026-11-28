# Plano de implementação · F04 · Ingressos e pagamentos

## Pré-requisitos

F01–F03 integradas. PostgreSQL e worker saudáveis. Use um teste de integração documentado que invoque as interfaces públicas de F04, com eventos isolados e relógio real para prazos do modo padrão.

## Fase 1 · Preparação

1. Criar tabelas, restrições e operações transacionais de reserva, edição e cancelamento.

## Fase 2 · Implementação

2. Entregar simulador, processamento persistente e consultas para os consumidores.

## Fase 3 · Validação

3. Provar concorrência, prazos, manutenção do preço e proteção contra resultados tardios.

Ao finalizar, execute as verificações do [contrato](contract.md) e encaminhe o commit para avaliação independente.
