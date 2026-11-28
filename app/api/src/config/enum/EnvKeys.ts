export enum EnvKeys {
  PORT = "PORT",
  DATABASE_URL = "DATABASE_URL",
  JWT_ACCESS_SECRET = "JWT_ACCESS_SECRET",
  JWT_ACCESS_TTL = "JWT_ACCESS_TTL",
  JWT_REFRESH_SECRET = "JWT_REFRESH_SECRET",
  JWT_REFRESH_TTL = "JWT_REFRESH_TTL",
  BCRYPT_COST = "BCRYPT_COST",
  NODE_ENV = "NODE_ENV",
  CORS_ORIGIN = "CORS_ORIGIN",
  UPLOADS_DIR = "UPLOADS_DIR",
  // Módulo DAST (scans via OWASP ZAP) — ver zap-runner.service.ts
  DAST_REPORTS_DIR = "DAST_REPORTS_DIR",
  DAST_SCAN_TIMEOUT_MS = "DAST_SCAN_TIMEOUT_MS",
  DAST_ZAP_IMAGE = "DAST_ZAP_IMAGE",
  // "true" bloqueia scans reais mesmo com Docker disponível — usado em
  // .env.test pra a suíte nunca depender de Docker/rede real (CLAUDE.md §12).
  DAST_FORCE_SIMULATE = "DAST_FORCE_SIMULATE",
  // Rede Docker onde o container do ZAP é criado. Preenchida no
  // docker-compose.yml (a API roda EM container e alcança o ZAP pelo nome do
  // container). Vazia = API rodando no host: o runner publica uma porta
  // efêmera em 127.0.0.1 e fala com o ZAP por lá. Ver zap-runner.service.ts.
  DAST_ZAP_NETWORK = "DAST_ZAP_NETWORK",
  // Teto de scans REAIS simultâneos (o watchdog enfileira o excedente).
  DAST_MAX_CONCURRENT_SCANS = "DAST_MAX_CONCURRENT_SCANS",
  // Tempo máximo esperando o daemon do ZAP responder /JSON/core/view/version/
  // depois do `docker run` (a JVM do ZAP leva ~20-40s pra subir).
  DAST_ZAP_STARTUP_TIMEOUT_MS = "DAST_ZAP_STARTUP_TIMEOUT_MS",
  // Teto de minutos do spider — sem isso um alvo grande rastreia "pra sempre"
  // e o scan só termina no timeout global.
  DAST_ZAP_SPIDER_MAX_DURATION_MIN = "DAST_ZAP_SPIDER_MAX_DURATION_MIN",
  // Silêncio máximo tolerado por scan em execução: o runner pulsa a cada
  // poll; sem pulso por esse tempo o watchdog aborta e avisa.
  DAST_HEARTBEAT_TIMEOUT_MS = "DAST_HEARTBEAT_TIMEOUT_MS",
  // Teto de RAM de CADA container do ZAP (formato do Docker: "2g", "1536m").
  // Complementa DAST_MAX_CONCURRENT_SCANS: aquele limita QUANTOS scans, este
  // limita QUANTO cada um consome. Sem os dois, 2 scans ainda derrubam a
  // máquina — medido em 2026-09-09, ver ADR-031 § "Limites de recurso".
  DAST_ZAP_MEMORY = "DAST_ZAP_MEMORY",
  // Teto de CPUs de cada container do ZAP (aceita fração: "2", "1.5").
  DAST_ZAP_CPUS = "DAST_ZAP_CPUS",
  // Consultas ao daemon: tentativas limitadas, sem repetir comandos de scan.
  DAST_ZAP_HTTP_TIMEOUT_MS = "DAST_ZAP_HTTP_TIMEOUT_MS",
  DAST_ZAP_HTTP_ATTEMPTS = "DAST_ZAP_HTTP_ATTEMPTS",
  // Rate limiting em memória, apropriado apenas para a instância única atual.
  RATE_LIMIT_ENABLED = "RATE_LIMIT_ENABLED",
  RATE_LIMIT_GLOBAL_RPS = "RATE_LIMIT_GLOBAL_RPS",
  RATE_LIMIT_GLOBAL_BURST = "RATE_LIMIT_GLOBAL_BURST",
  RATE_LIMIT_TENANT_RPS = "RATE_LIMIT_TENANT_RPS",
  RATE_LIMIT_TENANT_BURST = "RATE_LIMIT_TENANT_BURST",
  RATE_LIMIT_USER_RPS = "RATE_LIMIT_USER_RPS",
  RATE_LIMIT_USER_BURST = "RATE_LIMIT_USER_BURST",
  RATE_LIMIT_WRITE_PER_MINUTE = "RATE_LIMIT_WRITE_PER_MINUTE",
  RATE_LIMIT_EXPENSIVE_PER_MINUTE = "RATE_LIMIT_EXPENSIVE_PER_MINUTE",
  RATE_LIMIT_REPORT_PER_MINUTE = "RATE_LIMIT_REPORT_PER_MINUTE",
  RATE_LIMIT_DAST_PER_MINUTE = "RATE_LIMIT_DAST_PER_MINUTE",
  RATE_LIMIT_EXPORT_PER_MINUTE = "RATE_LIMIT_EXPORT_PER_MINUTE",
  // Teto de linhas da exportação Excel de findings (síncrona, em streaming).
  EXPORT_MAX_ROWS = "EXPORT_MAX_ROWS",
  RATE_LIMIT_AUTH_WINDOW_MS = "RATE_LIMIT_AUTH_WINDOW_MS",
  RATE_LIMIT_LOGIN_ACCOUNT_MAX = "RATE_LIMIT_LOGIN_ACCOUNT_MAX",
  RATE_LIMIT_LOGIN_IP_MAX = "RATE_LIMIT_LOGIN_IP_MAX",
  RATE_LIMIT_REGISTER_IP_MAX = "RATE_LIMIT_REGISTER_IP_MAX",
  RATE_LIMIT_REFRESH_PER_MINUTE = "RATE_LIMIT_REFRESH_PER_MINUTE",
  RATE_LIMIT_STORE_TTL_MS = "RATE_LIMIT_STORE_TTL_MS",
  RATE_LIMIT_STORE_MAX_KEYS = "RATE_LIMIT_STORE_MAX_KEYS",
  RATE_LIMIT_TENANT_CACHE_TTL_MS = "RATE_LIMIT_TENANT_CACHE_TTL_MS",
  RATE_LIMIT_TENANT_CACHE_MAX_KEYS = "RATE_LIMIT_TENANT_CACHE_MAX_KEYS",
  TRUST_PROXY_HOPS = "TRUST_PROXY_HOPS",
  // Assistente opcional: nunca exigir chave externa para iniciar a API.
  ASSISTANT_MODE = "ASSISTANT_MODE",
  GEMINI_API_KEY = "GEMINI_API_KEY",
  GEMINI_MODEL = "GEMINI_MODEL",
  ASSISTANT_TIMEOUT_MS = "ASSISTANT_TIMEOUT_MS",
  ASSISTANT_MAX_OUTPUT_TOKENS = "ASSISTANT_MAX_OUTPUT_TOKENS",
  // Voz da Vuvu (Gemini Live): desligada por padrão e sem custo enquanto não for habilitada.
  ASSISTANT_VOICE_ENABLED = "ASSISTANT_VOICE_ENABLED",
  ASSISTANT_VOICE_MAX_SECONDS = "ASSISTANT_VOICE_MAX_SECONDS",
  GEMINI_LIVE_MODEL = "GEMINI_LIVE_MODEL",
  GEMINI_LIVE_VOICE = "GEMINI_LIVE_VOICE",
  ASSISTANT_VOICE_NAME = "ASSISTANT_VOICE_NAME",
  RATE_LIMIT_ASSISTANT_USER_PER_HOUR = "RATE_LIMIT_ASSISTANT_USER_PER_HOUR",
  RATE_LIMIT_ASSISTANT_USER_BURST = "RATE_LIMIT_ASSISTANT_USER_BURST",
  RATE_LIMIT_ASSISTANT_GLOBAL_PER_HOUR = "RATE_LIMIT_ASSISTANT_GLOBAL_PER_HOUR",
  RATE_LIMIT_ASSISTANT_GLOBAL_BURST = "RATE_LIMIT_ASSISTANT_GLOBAL_BURST",

  // Chave OPCIONAL da API do NVD (NIST): sem ela, 5 consultas a cada 30 s; com ela, 50.
  NVD_API_KEY = "NVD_API_KEY",
  // Threat Intel (ADR-053): sincronização periódica com NVD, OSV, CISA KEV e EPSS.
  THREAT_INTEL_SYNC_ENABLED = "THREAT_INTEL_SYNC_ENABLED",
  THREAT_INTEL_SYNC_INTERVAL_MIN = "THREAT_INTEL_SYNC_INTERVAL_MIN",
}
