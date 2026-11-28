/**
 * notification-push.service.test.ts
 *
 * Unitário do aviso por push: resolve tokens, limita o corpo, leva a categoria e o link no `data`
 * (o app decide a tela por eles) e nunca lança, mesmo com o provedor fora do ar.
 */
import { NotificationPushService } from "../../src/services/notification-push.service";

const TOKEN = "ExponentPushToken[abc]";

function make(tokens: { id: string; expoPushToken: string | null }[], send = jest.fn().mockResolvedValue({ sent: 1, skipped: 0, failures: [] })) {
  const users = { findPushTokens: jest.fn().mockResolvedValue(tokens) };
  return { service: new NotificationPushService(users, send), users, send };
}

describe("NotificationPushService", () => {
  it("manda para quem tem token, com categoria e link no data", async () => {
    const { service, send } = make([{ id: "u1", expoPushToken: TOKEN }]);
    await service.enviar(["u1", "u2"], { category: "THREAT_KEV", title: "CVE-1 está sendo explorada", message: "Afeta nginx.", link: "/threat-intel?aba=afeta", extra: { matchId: "m1" } });
    expect(send).toHaveBeenCalledWith(
      [{ userId: "u1", expoPushToken: TOKEN }],
      "CVE-1 está sendo explorada",
      "Afeta nginx.",
      { category: "THREAT_KEV", link: "/threat-intel?aba=afeta", matchId: "m1" },
    );
  });

  it("não chama o provedor sem ninguém com token", async () => {
    const { service, send } = make([]);
    await service.enviar(["u1"], { category: "THREAT_MATCH", title: "t", message: "m", link: null });
    expect(send).not.toHaveBeenCalled();
  });

  it("encurta o corpo longo com reticências", async () => {
    const { service, send } = make([{ id: "u1", expoPushToken: TOKEN }]);
    await service.enviar(["u1"], { category: "THREAT_MATCH", title: "t", message: "x".repeat(400), link: null });
    const corpo = send.mock.calls[0][2] as string;
    expect(corpo.length).toBe(180);
    expect(corpo.endsWith("…")).toBe(true);
  });

  it("nunca lança: falha do provedor ou do banco só vira log", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const falha = make([{ id: "u1", expoPushToken: TOKEN }], jest.fn().mockRejectedValue(new Error("Expo fora do ar")));
    await expect(falha.service.enviar(["u1"], { category: "FINDING_CRITICO", title: "t", message: "m", link: null })).resolves.toBeUndefined();
    const banco = new NotificationPushService({ findPushTokens: jest.fn().mockRejectedValue(new Error("db")) });
    await expect(banco.enviar(["u1"], { category: "FINDING_CRITICO", title: "t", message: "m", link: null })).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });
});
