/**
 * nav.tsx — barra fixa da landing: dropdown "Produto" com as seções, atalho de
 * login e alternância de tema.
 *
 * Portado de `vulnera-landing/src/components/Nav.jsx`. Diferença principal: o
 * toggle de tema NÃO tem mais storage próprio — usa o `useTheme()` do app
 * (design/theme-provider), então a landing e o resto do produto compartilham a
 * mesma preferência. Os CTAs de conta viram `<Link>` do react-router.
 */

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, User, Sun, Moon } from "lucide-react";
import { useTheme } from "../../design/theme-provider";
import { AccessibilityMenu } from "../../design/accessibility-menu";
import { movimentoReduzido, usePreferenciasAcessibilidade } from "../../design/accessibility";
import { InteractiveLabel } from "../ui/interactive-label";
import { DURACAO, EASE } from "../../motion/tokens";
import { DESLOCAMENTO_MOTION_LANDING } from "./motion/tokens";
import { VulneraLogo } from "../ui/vulnera-logo";

const PRODUCT_LINKS = [
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Recursos", href: "#recursos" },
  { label: "Demo", href: "#demo" },
  { label: "Maturidade", href: "#maturidade" },
];

const LINKS = [
  { label: "Planos", href: "#planos" },
  { label: "Equipe", href: "#equipe" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [atTop, setAtTop] = useState(() => window.scrollY < 24);
  const { resolvido, definirTema } = useTheme();
  // Texto ampliado pelo menu de acessibilidade: os links centrais (atalhos de
  // rolagem, que já somem abaixo de md) passariam por cima dos botões da direita.
  const textoAmpliado = usePreferenciasAcessibilidade().escalaFonte > 1.1;
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateVisibility = () => setAtTop(window.scrollY < 24);

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const isDark = resolvido === "dark";

  function scrollToSection(event: ReactMouseEvent<HTMLAnchorElement>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;

    event.preventDefault();
    setOpen(false);
    if (window.location.hash !== href) window.history.pushState(null, "", href);
    target.scrollIntoView({
      behavior: movimentoReduzido() ? "instant" : "smooth",
      block: "start",
    });
  }

  return (
    // Fundo quase opaco, sem backdrop-blur: atrás da barra a cena anima a
    // 60 fps, e o desfoque era refeito a cada quadro — custava ~10 fps na
    // rolagem e picos de 150 ms na GPU integrada (medido em 2026-11-03).
    <motion.header
      className="fixed left-0 right-0 top-0 z-[30] border-b border-[rgba(var(--vx-accent-rgb),0.15)] bg-[rgba(var(--vx-bg-2-rgb),0.92)]"
    >
      <motion.div
        // rem, e não px: com o texto ampliado os botões crescem e a barra acompanha.
        animate={{ height: atTop ? "4.75rem" : "3rem" }}
        transition={{ duration: DURACAO.slow, ease: EASE.out }}
        className="mx-auto flex max-w-6xl items-center justify-between px-6"
      >
        <a href="#" className="group flex items-center gap-3 leading-none">
          <VulneraLogo className="h-[1.75rem] w-auto shrink-0 text-[var(--vx-accent)]" />
          <span className="flex flex-col">
            <span className="flex items-baseline gap-[3px] font-mono text-base font-bold tracking-widest text-[var(--vx-text)] transition-colors group-hover:text-[var(--vx-accent)]">
              VULNERA
              <span className="vx-blink h-[13px] w-[4px] bg-[var(--vx-accent)]" aria-hidden="true" />
            </span>
            <motion.span
              animate={{ opacity: atTop ? 1 : 0, height: atTop ? "auto" : 0, marginTop: atTop ? 4 : 0 }}
              transition={{ duration: DURACAO.base }}
              className="overflow-hidden font-mono text-[10px] tracking-[0.4em] text-[var(--vx-text-2)]"
            >
              SECURITY
            </motion.span>
          </span>
        </a>

        <nav
          aria-label="Navegação principal"
          className={`vx-main-nav hidden md:absolute md:left-1/2 md:-translate-x-1/2 md:items-center md:whitespace-nowrap ${textoAmpliado ? "" : "md:flex"}`}
        >
          <div ref={dropdownRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="flex items-center gap-[6px] font-mono text-sm tracking-wide text-[var(--vx-text-2)] transition-colors hover:text-[var(--vx-accent)]"
            >
              <InteractiveLabel effect="glitch">Produto</InteractiveLabel>
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: DURACAO.fast }}>
                <ChevronDown size={15} aria-hidden="true" />
              </motion.span>
            </button>

            <AnimatePresence>
              {open && (
                <motion.ul
                  initial={{ opacity: 0, y: -DESLOCAMENTO_MOTION_LANDING.menu }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -DESLOCAMENTO_MOTION_LANDING.menu }}
                  transition={{ duration: DURACAO.fast }}
                  className="absolute left-1/2 top-full mt-3 w-[224px] -translate-x-1/2 rounded-[6px] border border-[rgba(var(--vx-accent-rgb),0.2)] bg-[var(--vx-bg-2)] p-2 shadow-[var(--vx-elevated-shadow)]"
                >
                  {PRODUCT_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={(event) => scrollToSection(event, link.href)}
                        className="block rounded-[6px] px-3 py-2 font-mono text-sm text-[var(--vx-text-2)] transition-colors hover:bg-[rgba(var(--vx-accent-rgb),0.1)] hover:text-[var(--vx-accent)]"
                      >
                        <InteractiveLabel effect="glitch">{link.label}</InteractiveLabel>
                      </a>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(event) => scrollToSection(event, link.href)}
              className="shrink-0 font-mono text-sm tracking-wide text-[var(--vx-text-2)] transition-colors hover:text-[var(--vx-accent)]"
            >
              <InteractiveLabel effect="glitch">{link.label}</InteractiveLabel>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            aria-label="Entrar"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-[rgba(var(--vx-accent-rgb),0.2)] text-[var(--vx-text-2)] transition-colors hover:border-[var(--vx-accent)] hover:text-[var(--vx-accent)]"
          >
            <User size={17} aria-hidden="true" />
          </Link>
          <AccessibilityMenu className="h-10 w-10 rounded-[6px] border border-[rgba(var(--vx-accent-rgb),0.2)] text-[color:var(--vx-text-2)] hover:border-[var(--vx-accent)] hover:bg-transparent hover:text-[color:var(--vx-accent)]" />
          <button
            type="button"
            onClick={() => definirTema(isDark ? "light" : "dark")}
            aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
            className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-[rgba(var(--vx-accent-rgb),0.2)] text-[var(--vx-text-2)] transition-colors hover:border-[var(--vx-accent)] hover:text-[var(--vx-accent)]"
          >
            {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
          <motion.div
            animate={{ opacity: atTop ? 1 : 0, width: atTop ? "auto" : 0, marginLeft: atTop ? 0 : -12 }}
            transition={{ duration: DURACAO.base }}
            className="hidden overflow-hidden md:block"
          >
            <Link
              to="/request-access"
              className="block whitespace-nowrap rounded-[6px] border border-[var(--vx-accent)] px-5 py-[10px] font-mono text-sm font-bold tracking-wide text-[var(--vx-accent)] transition-all duration-[300ms] hover:bg-[var(--vx-accent)] hover:text-[var(--vx-on-accent)]"
            >
              <InteractiveLabel>Solicitar acesso →</InteractiveLabel>
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </motion.header>
  );
}
