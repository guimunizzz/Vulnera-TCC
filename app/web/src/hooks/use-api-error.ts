/**
 * use-api-error.ts
 *
 * Traduz erros da Vulnera API (código SCREAMING_SNAKE) pra mensagem PT-BR.
 *
 * O backend não é 100% consistente na chave do corpo do erro: alguns
 * controllers (auth, user) devolvem { code }, outros (plan, company,
 * subscription, application, project) devolvem { error } — ver CLAUDE.md,
 * ambos os formatos carregam o código em SCREAMING_SNAKE. Este hook lê os dois.
 */

import { useCallback } from "react";
import axios from "axios";

const MESSAGES: Record<string, string> = {
  // auth
  UNAUTHORIZED: "Você precisa estar logado para continuar.",
  INVALID_TOKEN: "Sua sessão expirou. Faça login novamente.",
  INVALID_CREDENTIALS: "E-mail ou senha incorretos.",
  EMAIL_ALREADY_EXISTS: "Este e-mail já está cadastrado.",
  INVALID_EMAIL: "E-mail inválido.",
  WEAK_PASSWORD: "A senha precisa ter pelo menos 8 caracteres.",

  // user
  USER_NOT_FOUND: "Usuário não encontrado.",
  FORBIDDEN: "Você não tem permissão para fazer isso.",
  SELF_DELETE_FORBIDDEN: "Você não pode remover a própria conta.",

  // plan
  PLAN_NOT_FOUND: "Plano não encontrado.",
  PLAN_ALREADY_EXISTS: "Já existe um plano com esse nome.",
  INVALID_MAX_APPLICATIONS: "Quantidade de aplicações inválida.",
  INVALID_MAX_PROJECTS: "Quantidade de projetos inválida.",
  INVALID_PRICE: "Preço inválido.",
  INVALID_INCLUDES_REMEDIATION: "Valor inválido para remediação incluída.",

  // company
  COMPANY_NOT_FOUND: "Empresa não encontrada.",
  COMPANY_ALREADY_EXISTS: "Já existe uma empresa com esse CNPJ.",
  INVALID_CNPJ: "CNPJ inválido. Use 14 dígitos ou o formato 00.000.000/0000-00.",
  INVALID_PLAN_ID: "Selecione um plano válido.",
  USER_ALREADY_HAS_COMPANY: "Você já está vinculado a uma empresa.",
  USER_HAS_NO_COMPANY: "Você ainda não tem uma empresa cadastrada.",

  // subscription
  SUBSCRIPTION_NOT_FOUND: "Assinatura não encontrada.",
  ALREADY_HAS_ACTIVE_SUBSCRIPTION: "Esta empresa já tem uma assinatura ativa.",
  SUBSCRIPTION_REQUEST_ALREADY_PENDING: "Já existe uma solicitação pendente para outro plano. Aguarde a decisão antes de solicitar outro.",

  // application
  APPLICATION_NOT_FOUND: "Aplicação não encontrada.",
  MISSING_COMPANY_ID: "Selecione a empresa da aplicação.",
  INVALID_URL: "URL inválida. Use o formato https://exemplo.com.",
  INVALID_ENVIRONMENT: "Ambiente inválido.",
  NO_ACTIVE_SUBSCRIPTION: "Sua empresa ainda não tem uma assinatura ativa. Aguarde a aprovação do admin.",
  PLAN_LIMIT_REACHED: "Limite de aplicações do plano atual atingido.",
  // contexto de risco (CP-1)
  INVALID_CRITICALITY: "Criticidade inválida.",
  INVALID_DATA_SENSITIVITY: "Sensibilidade do dado inválida.",
  INVALID_INTERNET_FACING: "Exposição à internet precisa ser sim ou não.",
  INVALID_BUSINESS_OWNER: "Dono de negócio: use até 180 caracteres.",
  INVALID_TECHNICAL_OWNER: "Dono técnico: use até 180 caracteres.",
  RISK_CONTEXT_REDUCTION_REQUIRES_ADMIN:
    "Reduzir criticidade, exposição, ambiente ou sensibilidade exige um administrador. Você pode aumentar; para diminuir, peça a um admin.",

  // SLA (CP-2)
  INVALID_SLA_DAYS: "Cada prazo precisa ser um número inteiro entre 1 e 365 dias.",
  INVALID_SLA_STATE: "Estado de SLA inválido.",
  INVALID_SOURCE_TYPE: "Origem inválida: use DAST, SAST, SCA ou manual.",
  // Threat Intel (ADR-053)
  TECH_ASSET_ALREADY_EXISTS: "Esta tecnologia já está no inventário.",
  TECH_ASSET_ALREADY_CONFIRMED: "Esta tecnologia já foi confirmada.",
  TECH_ASSET_NOT_SUGGESTED: "Só uma sugestão pode ser descartada.",
  TECH_ASSET_NOT_FOUND: "Tecnologia não encontrada.",
  THREAT_MATCH_NOT_FOUND: "CVE não encontrada para esta empresa.",
  INVALID_ECOSYSTEM: "Escolha um ecossistema da lista.",
  MISSING_PACKAGE_NAME: "Informe o nome do pacote.",
  INVALID_PACKAGE_NAME: "Nome de pacote inválido.",
  MISSING_CPE_PRODUCT: "Informe o fabricante e o produto.",
  INVALID_CPE_PRODUCT: "Fabricante ou produto inválido: use o nome do dicionário CPE (minúsculas, sem espaços).",
  INVALID_CPE_PART: "Tipo de produto inválido.",
  INVALID_TECH_KIND: "Escolha pacote ou produto.",
  INVALID_VERSION: "Versão inválida.",
  INVALID_DAYS: "Período inválido (1 a 30 dias).",
  CPE_SEARCH_UNAVAILABLE: "A busca no dicionário do NVD não respondeu agora. Digite o fabricante e o produto à mão.",
  // VRS (CP-3)
  INVALID_VRS_RANGE: "Faixa de prioridade inválida — use inteiros entre 0 e 100, com o mínimo abaixo do máximo.",

  // Risk Acceptance (CP-4)
  RISK_ACCEPTANCE_NOT_FOUND: "Aceite de risco não encontrado.",
  RISK_ACCEPTANCE_ALREADY_ACTIVE: "Já existe um aceite em aberto para este finding. Encerre o atual antes de pedir outro.",
  CANNOT_APPROVE_OWN_REQUEST: "Quem solicita não aprova. Outro administrador ou dono da empresa precisa decidir.",
  INVALID_EXPIRES_AT: "Prazo inválido — precisa ser uma data futura, no máximo 365 dias à frente.",
  EXPIRES_AT_EXCEEDS_REQUESTED: "O prazo aprovado não pode ser maior que o solicitado. Você pode encurtar, não estender.",
  INVALID_BUSINESS_JUSTIFICATION: "Descreva a justificativa de negócio com pelo menos 20 caracteres.",
  INVALID_COMPENSATING_CONTROLS: "Controles compensatórios: texto muito longo.",
  INVALID_REVIEW_NOTE: "Parecer muito longo.",
  MISSING_REVIEW_NOTE: "Escreva um parecer para registrar a decisão.",
  INVALID_RISK_ACCEPTANCE: "Filtro de aceite de risco inválido.",
  INVALID_REASON: "Descreva a razão com pelo menos 20 caracteres (10 para revogação).",

  // project
  PROJECT_NOT_FOUND: "Projeto não encontrado.",
  INVALID_NAME: "Informe um nome válido.",
  // CODE-FUT-01 — tokens de ingestão pela CI
  MISSING_NAME: "Informe um nome.",
  INVALID_EXPIRES_IN_DAYS: "A validade precisa ser um número inteiro de 1 a 365 dias.",
  TOKEN_NOT_FOUND: "Este token não existe mais.",
  INVALID_APPLICATION_ID: "Selecione uma aplicação válida.",
  INVALID_ANALYSIS_TYPE: "Tipo de análise inválido.",
  INVALID_ANALYSIS_LEVEL: "Nível de análise inválido.",
  INVALID_HAS_REMEDIATION: "Valor inválido para remediação.",
  APPLICATION_ALREADY_HAS_PROJECT: "Esta aplicação já tem um projeto de análise.",
  APPLICATION_INACTIVE: "Esta aplicação está inativa e não pode receber um novo projeto.",
  PROJECT_LIMIT_REACHED: "A empresa da aplicação atingiu o limite de projetos simultâneos do plano.",
  REMEDIATION_NOT_INCLUDED: "O plano da empresa da aplicação não inclui remediação.",
  INVALID_STATUS_TRANSITION: "Essa transição de status não é permitida.",

  // project member
  INVALID_USER_ID: "Selecione um usuário válido.",
  USER_NOT_PENTESTER: "Só é possível atribuir usuários com perfil Pentester.",
  MEMBER_ALREADY_EXISTS: "Este pentester já está atribuído ao projeto.",
  MEMBER_NOT_FOUND: "Este usuário não está atribuído ao projeto.",

  // vulnerability (finding)
  VULNERABILITY_NOT_FOUND: "Finding não encontrado.",
  INVALID_PROJECT_ID: "Selecione um projeto válido.",
  INVALID_TITLE: "Informe um título.",
  INVALID_DESCRIPTION: "Informe uma descrição.",
  INVALID_OWASP_CATEGORY: "Selecione uma categoria OWASP válida.",
  MISSING_CVSS_VECTOR: "Informe o vetor CVSS.",
  INVALID_CVSS_VECTOR: "Vetor CVSS inválido. Confira as 8 métricas (AV/AC/PR/UI/S/C/I/A).",
  INVALID_SEVERITY: "Selecione uma severidade válida.",
  MISSING_JUSTIFICATION: "A justificativa precisa ter pelo menos 20 caracteres.",

  // evidence
  EVIDENCE_NOT_FOUND: "Evidência não encontrada.",
  MISSING_FILE: "Selecione um arquivo.",
  INVALID_FILE_TYPE: "Tipo de arquivo não permitido. Use PNG, JPEG, PDF ou TXT.",
  FILE_TOO_LARGE: "Arquivo maior que o limite de 10MB.",

  // vulnerability comment
  COMMENT_NOT_FOUND: "Comentário não encontrado.",
  INVALID_CONTENT: "Escreva algo antes de comentar.",

  // comentários no grafo e análises do Exposure Graph (ADR-061)
  MISSING_COMMENT_BODY: "Escreva algo antes de comentar.",
  INVALID_COMMENT_BODY: "O comentário passou do limite de 2.000 caracteres.",
  MISSING_NODE_ID: "Selecione um nó do grafo para comentar.",
  INVALID_NODE_ID: "Este nó não pode receber comentários.",
  INVALID_GRAPH_KIND: "Grafo inválido.",
  MISSING_SCOPE: "Abra o grafo de uma análise para comentar.",
  INVALID_IMPACT_TYPE: "Escolha um pacote, uma CVE ou uma categoria.",
  INVALID_IMPACT_VALUE: "Alvo do raio de impacto inválido.",

  // report
  MISSING_PROJECT_ID: "Selecione um projeto válido.",
  INVALID_TYPE: "Tipo de relatório inválido.",
  PROJECT_NOT_READY_FOR_REPORT: "O projeto precisa estar em revisão ou concluído para gerar relatório.",

  // DAST (scans via OWASP ZAP)
  SIMULATED_SCAN_OPERATION_NOT_ALLOWED: "Demonstrações não podem ser promovidas nem comparadas como resultados reais.",
  INVALID_SCAN_MODE: "Não foi possível iniciar a análise. Recarregue a página e tente de novo.",
  REAL_SCAN_CONFIRMATION_REQUIRED: "Marque que você tem autorização para testar este alvo.",
  MISSING_TARGET_URL: "Informe a URL do alvo.",
  INVALID_TARGET_URL: "URL inválida. Use http:// ou https://, sem usuário e senha (ex.: https://exemplo.com).",
  // agendamentos DAST (ADR-056)
  AUTHORIZATION_MISSING: "Este alvo ainda não tem autorização de teste registrada. Registre a autorização antes de agendar.",
  AUTHORIZATION_EXPIRED: "A autorização de teste deste alvo venceu. Renove a autorização para continuar.",
  HOST_MISMATCH: "O endereço da aplicação mudou depois da autorização. Autorize de novo para o endereço atual.",
  APPLICATION_WITHOUT_URL: "A aplicação não tem URL cadastrada. Cadastre a URL antes de agendar.",
  SCHEDULE_NOT_FOUND: "Agendamento não encontrado. Ele pode ter sido removido.",
  INVALID_LIMIT: "Quantidade de execuções inválida. Use um número inteiro maior que zero.",
  INVALID_UNTIL: "Escolha uma data de validade futura, de no máximo um ano.",
  INVALID_TIMEZONE: "Fuso horário inválido.",
  INVALID_DAY_OF_WEEK: "Escolha o dia da semana.",
  INVALID_HOUR: "Horário inválido.",
  INVALID_MINUTE: "Horário inválido.",
  MODE_IS_IMMUTABLE: "O modo (Real ou Simulado) não muda depois de criado. Crie outro agendamento.",
  PROJECT_IS_IMMUTABLE: "O projeto não muda depois de criado. Crie outro agendamento.",
  QUEUE_UNAVAILABLE: "A fila de execução está fora do ar. O pedido ficou registrado e será processado quando ela voltar.",
  SCAN_ALREADY_RUNNING_FOR_TARGET: "Já existe uma análise em andamento para esse alvo. Acompanhe a que está rodando ou espere ela terminar.",
  SCAN_NOT_FOUND: "Análise não encontrada. Ela pode ter sido removida ou pertencer a outra pessoa.",
  REPORT_NOT_FOUND: "Relatório ainda não disponível para este scan.",
  FINDING_ALREADY_PROMOTED: "Este achado já virou uma vulnerabilidade e não pode ser promovido de novo.",

  // painel de filas (ADR-056)
  INVALID_QUEUE: "Fila desconhecida. Atualize a tela e tente de novo.",
  JOB_NOT_FOUND: "Job não encontrado. Ele pode ter sido removido da fila.",
  JOB_NOT_FAILED: "Só um job com falha pode ser tentado de novo. Ele já mudou de estado; atualize a tela.",
  RETRY_NOT_SUPPORTED: "Um scan DAST com falha não é reprocessado pela fila. Dispare um scan novo na tela de DAST.",
  QUEUE_DRIVER_MEMORY: "O motor de filas está em memória e não há job com falha para reprocessar.",

  // importação SAST/SCA (ADR-052)
  INVALID_FILE_FORMAT: "O arquivo não é um JSON válido. Envie o relatório SARIF ou CycloneDX gerado pela ferramenta.",
  UNSUPPORTED_REPORT_FORMAT: "Formato não reconhecido. São aceitos SARIF 2.1.0 (Semgrep, CodeQL, Trivy...) e CycloneDX (SBOM).",
  UNSUPPORTED_SARIF_VERSION: "Só SARIF 2.1.0 é aceito. Gere o relatório nessa versão.",
  IMPORT_TOO_LARGE: "O relatório tem mais de 5.000 achados. Divida a análise (por pasta ou por severidade) e importe em partes.",
  IMPORT_NOT_FOUND: "Importação não encontrada.",

  // rate limiting (a mensagem com o tempo de espera é montada em useApiError)
  RATE_LIMITED: "Muitas requisições em sequência. Aguarde alguns segundos e tente novamente.",

  // genérico
  INTERNAL_ERROR: "Algo deu errado no servidor. Tente novamente.",
};

function messageForCode(code: string): string {
  if (MESSAGES[code]) return MESSAGES[code];
  if (code.startsWith("MISSING_") || code.startsWith("INVALID_")) return "Verifique os dados informados.";
  if (code.endsWith("_NOT_FOUND")) return "Não encontrado.";
  if (code.endsWith("_ALREADY_EXISTS")) return "Este registro já existe.";
  return "Não foi possível concluir a ação. Tente novamente.";
}

/** Extrai o código bruto do erro — útil quando a tela precisa de lógica extra
 * além da mensagem genérica (ex: PLAN_LIMIT_REACHED mostrando o número do limite). */
export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    return (error.response?.data?.code ?? error.response?.data?.error) as string | undefined;
  }
  return undefined;
}

export function useApiError(): (error: unknown) => string {
  return useCallback((error: unknown): string => {
    const code = getApiErrorCode(error);
    if (code === "RATE_LIMITED" && axios.isAxiosError(error)) {
      const segundos = Number(error.response?.data?.retryAfterSeconds);
      if (Number.isFinite(segundos) && segundos > 0) return `Muitas requisições em sequência. Tente novamente em ${Math.ceil(segundos)} s.`;
    }
    if (code) return messageForCode(code);
    if (axios.isAxiosError(error)) {
      if (error.code === "ERR_NETWORK") return "Não foi possível conectar ao servidor. Verifique sua conexão ou se a API está no ar.";
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "O servidor demorou demais para responder. Tente novamente.";
      const status = error.response?.status ?? 0;
      if (status >= 500) return "O servidor encontrou um erro. Tente novamente em instantes.";
    }
    return "Não foi possível concluir a ação. Tente novamente.";
  }, []);
}
