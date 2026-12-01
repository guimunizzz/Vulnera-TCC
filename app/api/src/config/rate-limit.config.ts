/**
 * rate-limit.config.ts
 *
 * Centraliza a configuração de rate limiting da API. Existe para que limites
 * possam mudar por ambiente sem espalhar números por controllers ou rotas.
 * Consumido pela factory e pelos testes determinísticos do limiter.
 */

import { EnvVar } from "./EnvVar";
import { EnvKeys } from "./enum/EnvKeys";

const DEFAULT_ASSISTANT_USER_BURST = 5;
const DEFAULT_ASSISTANT_GLOBAL_BURST = 20;

export type RateLimitScope =
  | "global"
  | "ip"
  | "tenant"
  | "user"
  | "write"
  | "expensive"
  | "list"
  | "report"
  | "dast"
  | "export"
  | "assistant-user"
  | "assistant-global"
  | "auth-login-ip"
  | "auth-login-account"
  | "auth-refresh"
  | "ingest-ip";

export interface TokenBucketPolicy {
  ratePerSecond: number;
  burst: number;
}

export interface RateLimitConfig {
  enabled: boolean;
  trustProxyHops: number;
  storeTtlMs: number;
  storeMaxKeys: number;
  tenantCacheTtlMs: number;
  tenantCacheMaxKeys: number;
  policies: Record<RateLimitScope, TokenBucketPolicy>;
}

type RateLimitConfigOverrides = Partial<Omit<RateLimitConfig, "policies">> & {
  policies?: Partial<Record<RateLimitScope, TokenBucketPolicy>>;
};

function optionalNumber(key: EnvKeys, fallback: number, minimum = 0): number {
  const raw = EnvVar.getOptional(key, String(fallback));
  const value = Number(raw);
  if (!Number.isFinite(value) || value < minimum) return fallback;
  return value;
}

function optionalBoolean(key: EnvKeys, fallback: boolean): boolean {
  const raw = EnvVar.getOptional(key, String(fallback)).trim().toLowerCase();
  if (["true", "1"].includes(raw)) return true;
  if (["false", "0"].includes(raw)) return false;
  return fallback;
}

function perMinute(value: number, burst: number): TokenBucketPolicy {
  return { ratePerSecond: value / 60, burst };
}

function loadAssistantPolicies(): Pick<RateLimitConfig["policies"], "assistant-user" | "assistant-global"> {
  const replicas = Number(EnvVar.getOptional(EnvKeys.ASSISTANT_API_REPLICAS, "1"));
  const userBurst = Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_ASSISTANT_USER_BURST, DEFAULT_ASSISTANT_USER_BURST, 1));
  const globalBurst = Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_ASSISTANT_GLOBAL_BURST, DEFAULT_ASSISTANT_GLOBAL_BURST, 1));
  if (userBurst >= globalBurst) throw new Error("INVALID_ASSISTANT_BURST: o burst pessoal deve ser menor que o global");
  const localGlobalBurst = Math.floor(globalBurst / replicas);
  const localUserBurst = Math.min(Math.floor(userBurst / replicas), localGlobalBurst - 1);
  if (!Number.isSafeInteger(replicas) || replicas < 1 || localUserBurst < 1) {
    throw new Error("INVALID_ASSISTANT_API_REPLICAS: os limites precisam reservar pelo menos um token pessoal e outro compartilhado por processo");
  }

  // Dividir e arredondar o saldo inicial para baixo mantém o total do deployment.
  return {
    "assistant-user": {
      ratePerSecond: optionalNumber(EnvKeys.RATE_LIMIT_ASSISTANT_USER_PER_HOUR, 10, 0.01) / (3600 * replicas),
      burst: localUserBurst,
    },
    "assistant-global": {
      ratePerSecond: optionalNumber(EnvKeys.RATE_LIMIT_ASSISTANT_GLOBAL_PER_HOUR, 30, 0.01) / (3600 * replicas),
      burst: localGlobalBurst,
    },
  };
}

/**
 * Lê defaults seguros para produção. Testes usam `createRateLimitConfig()`
 * com overrides e a API padrão desliga o limiter HTTP quando NODE_ENV=test, para
 * que a suíte inteira não fique dependente da ordem das requisições.
 */
export function loadRateLimitConfig(): RateLimitConfig {
  // Medido em 28/11 (docs/RATE_LIMITING.md): uma página abre 3 a 7 GETs e cada um responde em 2–16 ms.
  // Com 1/s por usuário e 5/s na instância, quem clicava no menu a cada segundo levava 429 em
  // 19 de 30 requisições. Os padrões abaixo absorvem essa navegação; escrita, DAST, relatório,
  // exportação e login continuam com os baldes próprios, bem mais estreitos.
  const globalRps = optionalNumber(EnvKeys.RATE_LIMIT_GLOBAL_RPS, 30, 0.001);
  const tenantRps = optionalNumber(EnvKeys.RATE_LIMIT_TENANT_RPS, 10, 0.001);
  const userRps = optionalNumber(EnvKeys.RATE_LIMIT_USER_RPS, 5, 0.001);
  const authWindowMs = optionalNumber(EnvKeys.RATE_LIMIT_AUTH_WINDOW_MS, 5 * 60_000, 1_000);
  const authWindowSeconds = authWindowMs / 1_000;
  const testDefault = EnvVar.getOptional(EnvKeys.NODE_ENV, "development") !== "test";

  return createRateLimitConfig({
    enabled: optionalBoolean(EnvKeys.RATE_LIMIT_ENABLED, testDefault),
    trustProxyHops: Math.floor(optionalNumber(EnvKeys.TRUST_PROXY_HOPS, 0, 0)),
    storeTtlMs: Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_STORE_TTL_MS, 10 * 60_000, 1_000)),
    storeMaxKeys: Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_STORE_MAX_KEYS, 5_000, 100)),
    tenantCacheTtlMs: Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_TENANT_CACHE_TTL_MS, 60_000, 1_000)),
    tenantCacheMaxKeys: Math.floor(optionalNumber(EnvKeys.RATE_LIMIT_TENANT_CACHE_MAX_KEYS, 1_000, 10)),
    policies: {
      global: {
        ratePerSecond: globalRps,
        burst: optionalNumber(EnvKeys.RATE_LIMIT_GLOBAL_BURST, 120, 1),
      },
      // Uma origem não pode esgotar sozinha o bucket global de todos os tenants.
      ip: {
        ratePerSecond: optionalNumber(EnvKeys.RATE_LIMIT_IP_RPS, 20, 0.001),
        burst: optionalNumber(EnvKeys.RATE_LIMIT_IP_BURST, 90, 1),
      },
      tenant: {
        ratePerSecond: tenantRps,
        burst: optionalNumber(EnvKeys.RATE_LIMIT_TENANT_BURST, 60, 1),
      },
      user: {
        ratePerSecond: userRps,
        burst: optionalNumber(EnvKeys.RATE_LIMIT_USER_BURST, 40, 1),
      },
      write: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_WRITE_PER_MINUTE, 30, 1), 5),
      expensive: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_EXPENSIVE_PER_MINUTE, 10, 1), 3),
      // A lista de findings saiu do `expensive` (28/11): Dashboard, Achados e Remediação a chamam
      // com filtros diferentes e três páginas seguidas esgotavam a rajada de 3 (mediana medida: 16 ms).
      list: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_LIST_PER_MINUTE, 60, 1), 15),
      report: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_REPORT_PER_MINUTE, 3, 1), 2),
      dast: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_DAST_PER_MINUTE, 2, 1), 2),
      // Exportação Excel: lê até EXPORT_MAX_ROWS findings e monta um arquivo — mais pesada que uma busca.
      export: perMinute(optionalNumber(EnvKeys.RATE_LIMIT_EXPORT_PER_MINUTE, 6, 1), 2),
      ...loadAssistantPolicies(),
      "auth-login-ip": {
        ratePerSecond: optionalNumber(EnvKeys.RATE_LIMIT_LOGIN_IP_MAX, 20, 1) / authWindowSeconds,
        burst: optionalNumber(EnvKeys.RATE_LIMIT_LOGIN_IP_MAX, 20, 1),
      },
      "auth-login-account": {
        ratePerSecond: optionalNumber(EnvKeys.RATE_LIMIT_LOGIN_ACCOUNT_MAX, 5, 1) / authWindowSeconds,
        burst: optionalNumber(EnvKeys.RATE_LIMIT_LOGIN_ACCOUNT_MAX, 5, 1),
      },
      "auth-refresh": perMinute(optionalNumber(EnvKeys.RATE_LIMIT_REFRESH_PER_MINUTE, 10, 1), 3),
      // CODE-FUT-01: ingestão pela CI, por IP e ANTES de validar o token (freia
      // tentativa de adivinhar token). Fixo de propósito: uma pipeline manda 1–2 relatórios.
      "ingest-ip": perMinute(10, 5),
    },
  });
}

/** Cria uma cópia configurável para teste, sem ler ou alterar process.env. */
export function createRateLimitConfig(overrides: RateLimitConfigOverrides = {}): RateLimitConfig {
  const defaults: RateLimitConfig = {
    enabled: true,
    trustProxyHops: 0,
    storeTtlMs: 10 * 60_000,
    storeMaxKeys: 5_000,
    tenantCacheTtlMs: 60_000,
    tenantCacheMaxKeys: 1_000,
    policies: {
      global: { ratePerSecond: 5, burst: 15 },
      ip: { ratePerSecond: 1000, burst: 1000 },
      tenant: { ratePerSecond: 2, burst: 10 },
      user: { ratePerSecond: 1, burst: 10 },
      write: perMinute(30, 5),
      expensive: perMinute(10, 3),
      list: perMinute(60, 15),
      report: perMinute(3, 2),
      dast: perMinute(2, 2),
      export: perMinute(6, 2),
      "assistant-user": { ratePerSecond: 10 / 3600, burst: DEFAULT_ASSISTANT_USER_BURST },
      "assistant-global": { ratePerSecond: 30 / 3600, burst: DEFAULT_ASSISTANT_GLOBAL_BURST },
      "auth-login-ip": perMinute(4, 20),
      "auth-login-account": perMinute(1, 5),
      "auth-refresh": perMinute(10, 3),
      "ingest-ip": perMinute(10, 5),
    },
  };

  return {
    ...defaults,
    ...overrides,
    policies: { ...defaults.policies, ...overrides.policies },
  };
}
