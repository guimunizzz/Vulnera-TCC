/**
 * Confere estados, tempos, deformação e interrupção da Vuvu em camadas para não animar contra as preferências.
 * O WebGL é substituído por um dublê porque o jsdom não o implementa; consumido pelo Vitest sem API externa.
 */
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssistantMascot } from "./assistant-mascot";
import { vuvuCanLook, vuvuRigState } from "./vuvu-activity";
import { VUVU_BASE_POSE, VUVU_RIG_STATES, vuvuEyePoints, vuvuRigFrame, vuvuTransforms, withPitch } from "./vuvu-rig";

const preference = vi.hoisted(() => ({ reduced: false }));
vi.mock("../../motion/use-motion", () => ({ useMotion: () => ({ reduzido: preference.reduced }) }));

const fake = vi.hoisted(() => ({ supported: true, instances: [] as Record<string, ReturnType<typeof vi.fn>>[] }));
vi.mock("./vuvu-renderer", () => ({
  VuvuRenderer: {
    create: vi.fn(() => {
      if (!fake.supported) return null;
      const instance = {
        setActivity: vi.fn(), setMovingLeft: vi.fn(), setTracking: vi.fn(), setPointer: vi.fn(),
        setPaused: vi.fn(), setMouth: vi.fn(), resize: vi.fn(), destroy: vi.fn(),
      };
      fake.instances.push(instance);
      return instance;
    }),
  },
}));

beforeEach(() => {
  preference.reduced = false;
  fake.supported = true;
  fake.instances.length = 0;
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("atividades da Vuvu", () => {
  it("reações curtas voltam ao repouso e o erro permanece", () => {
    expect(vuvuRigState("greeting", 200)).toBe("waving");
    expect(vuvuRigState("greeting", 1500)).toBe("rest");
    expect(vuvuRigState("six-seven", 2000)).toBe("six-seven");
    expect(vuvuRigState("six-seven", 2880)).toBe("rest");
    expect(vuvuRigState("thinking", 60000)).toBe("thinking");
    expect(vuvuRigState("error", 60000)).toBe("failed");
    expect(vuvuRigState("listening", 600000)).toBe("listening");
    expect(vuvuRigState("speaking", 600000)).toBe("speaking");
    expect(vuvuRigState("moving", 0, true)).toBe("walk-left");
    expect(vuvuRigState("moving", 0, false)).toBe("walk-right");
  });

  it("não deixa o olhar sobrescrever o pensamento, o erro nem uma reação em andamento", () => {
    expect(vuvuCanLook("idle", 0)).toBe(true);
    expect(vuvuCanLook("thinking", 6000)).toBe(false);
    expect(vuvuCanLook("greeting", 400)).toBe(false);
    expect(vuvuCanLook("greeting", 1500)).toBe(true);
    expect(vuvuCanLook("error", 6000)).toBe(false);
    expect(vuvuCanLook("six-seven", 5000)).toBe(false);
    expect(vuvuCanLook("listening", 5000)).toBe(false);
    expect(vuvuCanLook("speaking", 5000)).toBe(false);
  });
});

describe("esqueleto da Vuvu", () => {
  it("no repouso respira sem flutuar nem se deslocar", () => {
    for (const t of [0, 0.4, 1.3, 2.7, 9]) {
      const pose = VUVU_RIG_STATES.rest(t);
      expect(pose.y).toBe(0);
      expect(pose.x).toBe(0);
      expect(Math.abs(pose.sq - 1)).toBeLessThan(0.02);
    }
  });

  it("durante a chamada fica no lugar, sem flutuar nem se deslocar", () => {
    for (const state of ["listening", "speaking"] as const) {
      for (const t of [0, 0.3, 1.1, 2.9, 8]) {
        const pose = VUVU_RIG_STATES[state](t);
        expect(pose.x).toBe(0);
        expect(pose.y).toBeLessThan(0.05);
        expect(Math.abs(pose.sq - 1)).toBeLessThan(0.03);
        expect(Math.abs(pose.yaw)).toBeLessThan(0.1);
      }
    }
  });

  it("na pose neutra mantém a arte no lugar, com o pé na origem", () => {
    const xf = vuvuTransforms(withPitch(vuvuRigFrame({ ...VUVU_BASE_POSE }, 0, [0, 0]), { ...VUVU_BASE_POSE }, 0));
    const out = [0, 0];
    xf.body(608, 1198, out);
    expect(out[0]).toBeCloseTo(0); expect(out[1]).toBeCloseTo(0);
    xf.head(608, 745, out);
    expect(out[0]).toBeCloseTo(0); expect(out[1]).toBeCloseTo(453);
    xf.armL(392, 826, out);
    expect(out[0]).toBeCloseTo(-216); expect(out[1]).toBeCloseTo(372);
  });

  it("desenha o olho como uma lua crescente fechada, inclusive triste", () => {
    for (const arch of [89, 10, -58]) {
      const points = vuvuEyePoints(469, 559, 166, arch, 52, 0);
      expect(points.length).toBeGreaterThan(40);
      expect(points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
      expect(points[0][0]).toBeCloseTo(points[points.length - 1][0]);
    }
  });
});

describe("componente da Vuvu", () => {
  it("liga a atividade, pausa na aba oculta e retoma a reação ao voltar", () => {
    const view = render(<AssistantMascot activity="thinking" />);
    const renderer = fake.instances[0];
    expect(renderer.setActivity).toHaveBeenLastCalledWith("thinking");
    expect(renderer.setPaused).toHaveBeenLastCalledWith(false);
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(renderer.setPaused).toHaveBeenLastCalledWith(true);
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    renderer.setActivity.mockClear();
    fireEvent(document, new Event("visibilitychange"));
    expect(renderer.setPaused).toHaveBeenLastCalledWith(false);
    expect(renderer.setActivity).toHaveBeenCalledWith("thinking");
    view.unmount();
    expect(renderer.destroy).toHaveBeenCalledTimes(1);
  });

  it("pausa contextual e movimento reduzido mantêm a pose neutra", () => {
    const view = render(<AssistantMascot activity="playful" paused />);
    expect(fake.instances[0].setPaused).toHaveBeenLastCalledWith(true);
    expect(view.container.querySelector(".vuvu-sprite")).toHaveAttribute("data-vuvu-paused");
    view.unmount();
    preference.reduced = true;
    render(<AssistantMascot activity="thinking" trackPointer />);
    expect(fake.instances[1].setPaused).toHaveBeenLastCalledWith(true);
    expect(fake.instances[1].setTracking).toHaveBeenLastCalledWith(false);
  });

  it("reinicia a reação quando a chave muda e expõe o estado para o assistente", () => {
    const view = render(<AssistantMascot activity="answered" reactionKey={1} />);
    const renderer = fake.instances[0];
    renderer.setActivity.mockClear();
    view.rerender(<AssistantMascot activity="answered" reactionKey={2} />);
    expect(renderer.setActivity).toHaveBeenCalledWith("answered");
    view.rerender(<AssistantMascot activity="six-seven" reactionKey={2} />);
    expect(view.container.querySelector(".vuvu-sprite")).toHaveAttribute("data-vuvu-state", "six-seven");
  });

  it("segue somente o mouse, nunca o toque", () => {
    render(<AssistantMascot trackPointer />);
    const renderer = fake.instances[0];
    expect(renderer.setTracking).toHaveBeenLastCalledWith(true);
    act(() => { window.dispatchEvent(Object.assign(new MouseEvent("pointermove", { clientX: 150, clientY: 50 }), { pointerType: "mouse" })); });
    expect(renderer.setPointer).toHaveBeenLastCalledWith({ x: 150, y: 50 });
    renderer.setPointer.mockClear();
    act(() => { window.dispatchEvent(Object.assign(new MouseEvent("pointermove", { clientX: 10, clientY: 10 }), { pointerType: "touch" })); });
    expect(renderer.setPointer).not.toHaveBeenCalled();
  });

  it("mantém a ajuda utilizável sem WebGL e se a imagem estática falhar", () => {
    fake.supported = false;
    const view = render(<AssistantMascot />);
    const still = view.container.querySelector("img.vuvu-still")!;
    expect(still).toBeInTheDocument();
    fireEvent.error(still);
    expect(view.container.querySelector(".vuvu-fallback")).toHaveTextContent("V");
  });
});
