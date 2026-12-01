/** A API não sobe em produção com segredo JWT de exemplo, curto ou repetido. */
import { assertJwtSecretsSafe } from "../../src/utils/jwt.util";

const original = { ...process.env };
afterEach(() => { process.env = { ...original }; });

function comSegredos(access: string, refresh: string, nodeEnv = "production") {
  process.env.NODE_ENV = nodeEnv;
  process.env.JWT_ACCESS_SECRET = access;
  process.env.JWT_REFRESH_SECRET = refresh;
}

it("recusa o default do compose, segredo curto e segredos iguais em produção", () => {
  comSegredos("dev_access_secret_troque_em_producao_0123456789", "dev_refresh_secret_troque_em_producao_9876543210");
  expect(assertJwtSecretsSafe).toThrow("UNSAFE_JWT_SECRET");
  comSegredos("curto", "b".repeat(40));
  expect(assertJwtSecretsSafe).toThrow("UNSAFE_JWT_SECRET");
  comSegredos("a".repeat(40), "a".repeat(40));
  expect(assertJwtSecretsSafe).toThrow("UNSAFE_JWT_SECRET");
});

it("aceita segredos fortes em produção e não interfere fora dela", () => {
  comSegredos("k3J9xQ2mV8pL4wZ7rT1yH6nB5cF0dG2s", "Z8vN1qW4eR7tY0uI3oP6aS9dF2gH5jK8");
  expect(assertJwtSecretsSafe).not.toThrow();
  comSegredos("curto", "curto", "development");
  expect(assertJwtSecretsSafe).not.toThrow();
});
