# Especificação técnica · F03 · Gestão de eventos e vitrine

[PRD](../PRD.md) · Dependências diretas: F02

## Visão técnica

F03 entrega rascunho, publicação, edição e consulta pública. F04 acrescenta a restrição de lotação ocupada e F07 acrescenta as operações à mesma página.

## Interfaces

`GET /` lista apenas publicados não cancelados. `GET /organizador/eventos` lista os próprios. `GET` e `POST /organizador/eventos/novo` criam o rascunho. `GET /organizador/eventos/:id` é a URL de gestão. `POST /organizador/eventos/:id/editar` e `POST /organizador/eventos/:id/publicar` alteram estado, com 303 após sucesso. Validação retorna 422. Perfil incorreto recebe 403, identidade ausente é redirecionada e evento inexistente ou de outro dono retorna 404 sem dados do recurso.

## Dados e decisões

`events(id UUID, organizer_id, name, starts_at timestamptz, location, capacity integer, price_cents integer, status, cancelled_at)`. Restrições para lotação e preço positivos. Converta reais para centavos por validação decimal sem arredondamento silencioso. Formulários usam `America/Sao_Paulo` com indicação de fuso. Persistir instante e expor ISO 8601. Comparar relógio na criação e edição. Escrever via serviços de evento; F04 estende a edição para usar o protocolo de bloqueio.

## Handoff e testes

Expor consultas de publicação/metadata e autorização por proprietário. Reservar extensões para checkout e operações na composição da interface. Testar projeção pública, regras de campos, acesso direto, propriedade nas gravações e URLs estáveis.
