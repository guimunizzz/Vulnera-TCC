/**
 * Mostra a Vuvu animada em camadas e liga o renderizador às preferências e ao contexto do assistente.
 * Sem renders por quadro no React; consumido pelo botão flutuante e pelo painel do chat.
 */
import { useEffect, useRef, useState } from "react";
import { useMotion } from "../../motion/use-motion";
import fallbackImage from "../../assets/vuvu/layers/fallback.webp";
import { VuvuRenderer } from "./vuvu-renderer";
import type { VuvuActivity } from "./vuvu-activity";

interface Props {
  activity?: VuvuActivity;
  paused?: boolean;
  trackPointer?: boolean;
  reactionKey?: string | number;
  movingLeft?: () => boolean;
}

export function AssistantMascot({ activity = "idle", paused = false, trackPointer = false, reactionKey, movingLeft }: Props) {
  const { reduzido } = useMotion();
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<VuvuRenderer | null>(null);
  const direction = useRef(movingLeft);
  const [failed, setFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  direction.current = movingLeft;

  useEffect(() => {
    const element = canvas.current;
    if (!element || failed) return;
    const instance = VuvuRenderer.create(element, { onFail: () => setFailed(true) });
    if (!instance) { setFailed(true); return; }
    renderer.current = instance;
    instance.setMovingLeft(() => direction.current?.() ?? false);
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(element);
    instance.resize();
    return () => { observer.disconnect(); instance.destroy(); renderer.current = null; };
  }, [failed]);

  useEffect(() => { renderer.current?.setActivity(activity); }, [activity, reactionKey, failed]);

  useEffect(() => {
    const instance = renderer.current;
    if (!instance) return;
    const apply = () => instance.setPaused(paused || reduzido || document.hidden);
    // Ao voltar para a aba, a reação recomeça em vez de pular para o meio.
    const visibility = () => { apply(); if (!document.hidden) instance.setActivity(activity); };
    apply();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [paused, reduzido, activity, failed]);

  useEffect(() => {
    const instance = renderer.current;
    if (!instance) return;
    const on = trackPointer && !paused && !reduzido;
    instance.setTracking(on);
    if (!on) return;
    const move = (event: PointerEvent) => { if (event.pointerType !== "touch") instance.setPointer({ x: event.clientX, y: event.clientY }); };
    const leave = () => instance.setPointer(null);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); };
  }, [trackPointer, paused, reduzido, failed]);

  return <span ref={root} className={`vuvu-sprite${activity === "six-seven" ? " vuvu-six-seven" : ""}`} data-vuvu-state={activity}
    data-vuvu-paused={paused || reduzido || undefined} aria-hidden="true">
    {!failed ? <canvas ref={canvas} className="vuvu-canvas" />
      : imageFailed ? <span className="vuvu-fallback">V</span>
        : <img className="vuvu-still" src={fallbackImage} alt="" draggable={false} onError={() => setImageFailed(true)} />}
  </span>;
}
