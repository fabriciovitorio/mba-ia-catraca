# Especificação técnica · F02 · Contas e sessões

[PRD](../PRD.md) · Dependências diretas: F01

## Visão técnica

F02 entrega identidade de visitante, participante e organizador. Usa HTML em português e formulários com redirecionamento após gravações. Somente a carga inicial cria organizadores.

## Arquitetura e interfaces

`GET` e `POST /cadastro`, `GET` e `POST /entrar`, `POST /sair`. Resposta de sucesso aos POSTs usa 303. Formulários inválidos retornam 422 com mensagem, e identidade inválida no login retorna 401 com mensagem genérica. Expor `identificarSessao` e guardas de participante e organizador. Visitante recebe redirecionamento para entrada nas páginas privadas e perfil incompatível recebe 403. F03 aplica também propriedade do evento.

## Proteção de sessão

Cookie opaco `catraca_sid` com `HttpOnly`, `SameSite=Lax`, `Path=/`, tempo de vida e `Secure` quando houver HTTPS. Token aleatório com hash armazenado, renovado ao entrar e revogado ao sair. Restringir POSTs de navegador à origem do produto por validação de origem e token anti-CSRF, inclusive entrada e saída. Senhas com `scrypt`, salt aleatório e comparação em tempo constante. Nunca registrar senhas ou tokens.

## Dados e testes

`users(id, name, email, password_hash, role)` com e-mail canônico único e perfil validado. `sessions(token_hash, user_id, expires_at)`. Carga inicial idempotente com dois organizadores e um participante, e política de atualização que não promove participantes existentes. Testar cadastro duplicado, perfil injetado, sessão expirada, logout e persistência após reinício.
