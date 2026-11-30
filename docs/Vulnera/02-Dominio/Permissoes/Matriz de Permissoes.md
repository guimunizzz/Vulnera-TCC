---
type: permissao
tags: [domain, source-of-truth]
status: ativo
---

# Matriz de Permissoes

> [!info] Adesão, gestão de equipes e sessões · ADR-058
> ADMIN decide adesões e assinaturas, administra a equipe da empresa explicitamente selecionada e pode recuperar um OWNER histórico na empresa original. CLIENT OWNER edita o perfil da própria empresa, administra sua equipe e solicita assinatura no fluxo legado. CLIENT MEMBER usa recursos operacionais autorizados da empresa. A empresa e os papéis vêm do banco. A desativação bloqueia novas requisições e refresh.
> O histórico de agendamentos DAST por URL sem vínculo empresarial segue a exceção global do ADR-056. O claim de agendamento revalida identidade, escopo, host e autorização vigente antes do runner.

> [!info] Atualizada em 2026-09-10 com o módulo [[DAST]]
> `PENTESTER` e `ADMIN` têm acesso total ao módulo; `CLIENT` (Owner ou Member) **não tem acesso nenhum** — sem item de menu e com 403 em qualquer rota `/dast/*` ou `/api/dast/*`. Não existe meio-termo de visibilidade, diferente de [[Vulnerability]], que o cliente lê.
> Dentro do módulo, cada `PENTESTER` enxerga os próprios scans e a exceção de agendamentos globais por URL descrita no ADR-056. `ADMIN` vê todos. Promover um achado exige ser [[ProjectMember]] do projeto de destino.

## Admin
Pode:
- gerenciar plataforma
- selecionar empresa na Central de solicitações → Equipes e consultar pessoas, convites e auditoria. Pode emitir, reenviar e revogar convites e desativar integrantes MEMBER. A API usa o tenant do caminho administrativo e o ADMIN ativo do banco.
- cadastrar aplicação escolhendo uma empresa existente; a assinatura ativa e o limite do plano dessa empresa continuam obrigatórios
- disparar e ver **qualquer** scan DAST, triar e promover achados
- ativar assinatura
- atribuir pentester
- registrar finding
- avaliar maturidade
- ver dashboard global

## Pentester
Pode:
- disparar scans DAST, ver **os próprios**, triar achados e promovê-los para projetos em que é membro
- atuar em projetos atribuídos
- registrar findings
- comentar
- gerar relatório

## Client Owner
Pode:
- criar empresa na ativação da adesão aprovada ou retomar o onboarding legado quando autorizado
- editar empresa própria
- consultar a equipe própria e os respectivos convites e histórico. Pode emitir, reenviar e revogar convites e desativar integrantes MEMBER da própria empresa.
- cadastrar aplicação
- abrir projeto
- comentar
- baixar relatório
- abrir ticket

## Client Member
Pode:
- consultar a equipe própria em modo de leitura com ID, nome e papel dos integrantes ativos
- cadastrar aplicação
- abrir projeto
- comentar
- baixar relatório
- abrir ticket

Na criação de Application, CLIENT continua usando somente a empresa associada
ao próprio usuário; um `companyId` enviado no corpo da requisição é ignorado.
ADMIN escolhe o destino apenas na criação; o vínculo não pode ser alterado
depois. Ver [[ADR-043 - Alvo administrativo explicito na criacao de Application]].
