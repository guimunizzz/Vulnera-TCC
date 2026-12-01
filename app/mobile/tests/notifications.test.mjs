/** Valida para onde cada aviso leva, o texto do tempo e o contador do sino, sem rede nem dados reais. */
import test from "node:test";
import assert from "node:assert/strict";
import { badgeLabel, isUrgentNotification, notificationIcon, notificationTarget, timeAgo } from "../src/lib/notifications.ts";

test("finding crítico abre o finding, preferindo o id do push e caindo para o link", () => {
  assert.deepEqual(notificationTarget({ category: "FINDING_CRITICO", vulnerabilityId: "abc-123", link: "/findings/outro" }), { pathname: "/(tabs)/home/finding/[id]", params: { id: "abc-123" } });
  assert.deepEqual(notificationTarget({ category: "FINDING_CRITICO", link: "/findings/f_9" }), { pathname: "/(tabs)/home/finding/[id]", params: { id: "f_9" } });
});

test("ids estranhos nunca viram rota", () => {
  for (const bad of ["../x", "a/b", "a b", "", "x".repeat(80), 7, null]) {
    assert.equal(notificationTarget({ category: "FINDING_CRITICO", vulnerabilityId: bad }), null);
  }
  assert.equal(notificationTarget({ category: "FINDING_CRITICO", link: "/findings/../admin" }), null);
  assert.equal(notificationTarget({ category: "FINDING_CRITICO", link: "https://evil.example/findings/1" }), null);
});

test("avisos de CVE abrem a Threat Intel e o resto fica na central", () => {
  for (const category of ["THREAT_KEV", "THREAT_MATCH", "THREAT_DIGEST"]) {
    assert.deepEqual(notificationTarget({ category, link: "/threat-intel?aba=afeta" }), { pathname: "/(tabs)/security", params: { section: "intel" } });
  }
  assert.equal(notificationTarget({ category: "OUTRA" }), null);
  assert.equal(notificationTarget({}), null);
});

test("ícone e urgência por categoria", () => {
  assert.equal(notificationIcon("FINDING_CRITICO"), "alert-circle");
  assert.equal(notificationIcon("THREAT_KEV"), "flame");
  assert.equal(notificationIcon("qualquer"), "notifications-outline");
  assert.equal(isUrgentNotification("THREAT_KEV"), true);
  assert.equal(isUrgentNotification("THREAT_DIGEST"), false);
});

test("contador do sino", () => {
  assert.equal(badgeLabel(0), null);
  assert.equal(badgeLabel(-2), null);
  assert.equal(badgeLabel(Number.NaN), null);
  assert.equal(badgeLabel(3), "3");
  assert.equal(badgeLabel(10), "9+");
});

test("tempo relativo", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  const ago = (ms) => new Date(now.getTime() - ms).toISOString();
  assert.equal(timeAgo(ago(20_000), now), "agora");
  assert.equal(timeAgo(ago(5 * 60_000), now), "há 5 min");
  assert.equal(timeAgo(ago(3 * 3_600_000), now), "há 3 h");
  assert.equal(timeAgo(ago(30 * 3_600_000), now), "ontem");
  assert.equal(timeAgo(ago(3 * 86_400_000), now), "há 3 dias");
  assert.equal(timeAgo("lixo", now), "");
  assert.equal(timeAgo(new Date(now.getTime() + 60_000).toISOString(), now), "agora");
});
