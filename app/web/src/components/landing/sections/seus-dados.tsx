/**
 * seus-dados.tsx — o que fica no servidor de quem usa o Vulnera e o que sai,
 * dito item por item.
 *
 * Cada linha foi conferida no código em 2026-12-01 (chamadas `fetch` da API,
 * Turnstile, push do Expo e gateway do Gemini). A promessa é "seus achados
 * ficam no seu servidor", não "nada sai": Threat Intel, sensores do DAST,
 * push e a IA opcional falam com serviços externos, e a seção diz o que cada
 * um leva e como evitar.
 */

import { Check, Lock } from "lucide-react";
import { Reveal, TituloDecodificado } from "../ui";

const FICA = [
  "Achados, evidências e comentários",
  "Relatórios: o PDF é montado no seu navegador",
  "Credenciais e a trilha de auditoria",
  "Seu código: o Vulnera recebe só o relatório do Semgrep, CodeQL, Trivy ou Grype, nunca o repositório",
];

const SAI = [
  {
    quem: "Threat Intel",
    leva: "Nome e versão dos produtos e pacotes cadastrados, e números de CVE, para o NVD, OSV, CISA e FIRST.",
    evitar: "A sincronização pode ser desligada na configuração.",
  },
  {
    quem: "Scanner DAST",
    leva: "Acessa o endereço que você informou e consulta o IP público e o domínio do alvo no InternetDB e no crt.sh.",
    evitar: "O modo simulado não acessa nada.",
  },
  {
    quem: "Vuvu, a assistente",
    leva: "Com a IA ligada (hoje o Gemini), só o que você digita na conversa vai ao provedor. Ela não lê achados nem projetos.",
    evitar: "Vem desligada: sem ela, a ajuda local responde.",
  },
  {
    quem: "Aviso no celular",
    leva: "O título do finding crítico e o nome do projeto passam pelo serviço de push do Expo.",
    evitar: "Só para quem instala o app.",
  },
  {
    quem: "Pedido de acesso",
    leva: "O desafio anti-robô do formulário é validado pela Cloudflare.",
    evitar: "Só nesse formulário público.",
  },
];

export default function SeusDados() {
  return (
    <section id="seus-dados" className="vx-grid-bg flex min-h-screen items-center px-6 py-24">
      <div className="vx-superficie mx-auto w-full max-w-5xl">
        <Reveal className="text-center" variante="fade">
          <p className="font-mono text-sm tracking-widest text-[var(--vx-accent)]">{"// SEUS DADOS"}</p>
          <TituloDecodificado className="mt-4 text-3xl font-bold text-[var(--vx-text)] md:text-4xl">
            Seus achados ficam no seu servidor.
          </TituloDecodificado>
          <p className="mx-auto mt-4 max-w-2xl text-[var(--vx-text-2)]">
            Dá para rodar o Vulnera inteiro na sua infraestrutura com Docker Compose: banco, arquivos e
            relatórios ficam na sua rede. O painel não tem analytics nem rastreador.
          </p>
        </Reveal>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-[1fr_1.25fr]">
          <Reveal className="flex" variante="mascara">
            <div className="w-full rounded-[6px] border border-[rgba(var(--vx-accent-rgb),0.5)] bg-[var(--vx-bg-2)] p-8 shadow-[0_0_40px_rgba(var(--vx-accent-rgb),0.15)]">
              <div className="flex items-center gap-3">
                <Lock
                  size={28}
                  className="shrink-0 text-[var(--vx-accent)]"
                  style={{ filter: "drop-shadow(0 0 8px rgba(var(--vx-accent-rgb),0.4))" }}
                  aria-hidden="true"
                />
                <h3 className="text-xl font-bold text-[var(--vx-text)]">Fica com você</h3>
              </div>
              <ul className="mt-6 space-y-4">
                {FICA.map((item) => (
                  <li key={item} className="flex gap-3 text-[var(--vx-text)]">
                    <Check size={18} className="mt-[3px] shrink-0 text-[var(--vx-accent)]" aria-hidden="true" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal ordem={1} className="flex" variante="fade">
            <div className="w-full rounded-[6px] border border-[rgba(var(--vx-neutral-rgb),0.25)] p-8">
              <h3 className="text-xl font-bold text-[var(--vx-text)]">Sai, e só isto</h3>
              <dl className="mt-6 space-y-5">
                {SAI.map((item) => (
                  <div key={item.quem}>
                    <dt className="font-mono text-xs tracking-widest text-[var(--vx-accent-soft)]">{item.quem}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--vx-text-2)]">
                      {item.leva} <span className="text-[var(--vx-text-3)]">{item.evitar}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
