/**
 * sbom-osv.service.ts
 *
 * O QUE FAZ (CODE-FUT-02)
 * Um SBOM CycloneDX sem a seção `vulnerabilities` (só a lista de componentes,
 * como o `syft` ou o `trivy --format cyclonedx` sem `--scanners vuln` geram)
 * deixa de virar "0 achados": os `purl` dos componentes são consultados no OSV
 * (osv.dev) com o mesmo cliente da Threat Intel, e cada aviso que afeta a
 * versão em uso vira um achado SCA no MESMO formato e com o MESMO fingerprint
 * que o parser daria se a ferramenta tivesse trazido a vulnerabilidade.
 *
 * LIMITES
 * Até MAX_COMPONENTES_OSV componentes (um `querybatch`) e MAX_AVISOS_OSV avisos
 * detalhados por importação, CONCORRENCIA chamadas de detalhe por vez; o que
 * passar disso vira aviso na importação. O OSV fora do ar não derruba a
 * importação: fica a lista de componentes, como antes, com o motivo no aviso.
 */

import { createHash } from "node:crypto";
import type { FontesDeAvisos } from "./threat-intel/fontes";
import { pacoteDoPurl, versaoCorrigidaNoOsv, type AvisoNormalizado, type Severidade } from "../utils/threat-intel.util";
import {
  AVISO_SBOM_SEM_VULNERABILIDADES,
  MAX_FINDINGS_PER_IMPORT,
  severityFromScore,
  type CodeSeverity,
  type ParsedCodeFinding,
  type ParsedCodeReport,
} from "../utils/code-import.util";

export const MAX_COMPONENTES_OSV = 1000;
export const MAX_AVISOS_OSV = 200;
const CONCORRENCIA = 8;

const SEVERIDADE: Record<Severidade, CodeSeverity> = { CRITICAL: "CRITICAL", HIGH: "HIGH", MEDIUM: "MEDIUM", LOW: "LOW", NONE: "INFO" };

type Pacote = NonNullable<ReturnType<typeof pacoteDoPurl>> & { purl: string; version: string };
type Detalhe = { aviso: AvisoNormalizado; bruto: unknown };

/** Mesma fórmula do parser CycloneDX: o achado casa com o de um SBOM que já trazia a CVE. */
function fingerprint(purl: string, advisoryId: string): string {
  return createHash("sha256").update(["cyclonedx", purl, advisoryId].join("|")).digest("hex");
}

async function emLotes<T, R>(itens: T[], limite: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const saida: R[] = new Array(itens.length);
  let proximo = 0;
  const trabalhador = async () => {
    while (proximo < itens.length) {
      const i = proximo++;
      saida[i] = await fn(itens[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, trabalhador));
  return saida;
}

export class SbomOsvService {
  constructor(private readonly fontes: Pick<FontesDeAvisos, "osvLote" | "osvAviso">) {}

  /** Devolve o relatório com os achados do OSV; qualquer outro relatório volta igual. */
  async enriquecer(report: ParsedCodeReport): Promise<ParsedCodeReport> {
    if (report.format !== "CYCLONEDX" || !report.warnings.includes(AVISO_SBOM_SEM_VULNERABILIDADES)) return report;

    const porPurl = new Map<string, Pacote>();
    for (const c of report.components) {
      const p = pacoteDoPurl(c.purl);
      // Sem versão o OSV devolveria todo aviso que o pacote já teve: não serve.
      const version = p?.version ?? c.version;
      if (p && c.purl && version) porPurl.set(c.purl, { ...p, version, purl: c.purl });
    }
    const todos = [...porPurl.values()];
    if (todos.length === 0) {
      return { ...report, warnings: [...report.warnings, "Nenhum componente tem `purl` com versão de um ecossistema que o OSV cobre (npm, PyPI, Maven, Go, NuGet, RubyGems, crates.io, Packagist)."] };
    }
    const pacotes = todos.slice(0, MAX_COMPONENTES_OSV);

    let idsPorPacote: string[][];
    let detalhes: Map<string, Detalhe | null>;
    try {
      idsPorPacote = await this.fontes.osvLote(pacotes.map((p) => ({ ecosystem: p.ecosystem, name: p.name, version: p.version })));
      const ids = [...new Set(idsPorPacote.flat())];
      const consultar = ids.slice(0, MAX_AVISOS_OSV);
      const lidos = await emLotes(consultar, CONCORRENCIA, (id) => this.fontes.osvAviso(id));
      detalhes = new Map(consultar.map((id, i) => [id, lidos[i]]));
      if (ids.length > consultar.length) {
        report = { ...report, warnings: [...report.warnings, `O OSV apontou ${ids.length} avisos; só os primeiros ${MAX_AVISOS_OSV} foram detalhados nesta importação.`] };
      }
    } catch (error) {
      const motivo = error instanceof Error ? error.message : "falha desconhecida";
      return { ...report, warnings: [...report.warnings, `Não foi possível consultar o OSV (${motivo}): só a lista de componentes foi lida.`] };
    }

    const achados = new Map<string, ParsedCodeFinding>();
    pacotes.forEach((p, i) => {
      for (const id of idsPorPacote[i] ?? []) {
        const d = detalhes.get(id);
        if (!d) continue;
        const { aviso } = d;
        const fp = fingerprint(p.purl, aviso.id);
        if (achados.has(fp)) continue;
        const corrigida = versaoCorrigidaNoOsv(d.bruto, p.ecosystem, p.name, p.version);
        const label = `${p.name}@${p.version}`;
        achados.set(fp, {
          fingerprint: fp,
          category: "SCA",
          ruleId: aviso.id,
          title: `${aviso.id} em ${label}`.slice(0, 500),
          severity: aviso.severity ? SEVERIDADE[aviso.severity] : aviso.cvssScore !== null ? severityFromScore(aviso.cvssScore) : "MEDIUM",
          cweId: aviso.cweId, // só o número, como o extractCwe do parser
          filePath: null,
          startLine: null,
          endLine: null,
          snippet: null,
          packageName: p.name,
          packageVersion: p.version,
          purl: p.purl,
          fixedVersion: corrigida,
          advisoryId: aviso.id,
          cvssScore: aviso.cvssScore,
          cvssVector: aviso.cvssVector,
          description: aviso.description ?? aviso.title,
          recommendation: corrigida ? `Atualize ${p.name} para ${corrigida} ou superior.` : null,
          helpUri: `https://osv.dev/vulnerability/${encodeURIComponent(aviso.aliases.find((a) => !a.startsWith("CVE-")) ?? aviso.id)}`,
        });
      }
    });

    const warnings = report.warnings.filter((w) => w !== AVISO_SBOM_SEM_VULNERABILIDADES);
    warnings.push(`O SBOM não traz a seção \`vulnerabilities\`: as vulnerabilidades foram consultadas no OSV (osv.dev) pelos \`purl\` de ${pacotes.length} componente(s).`);
    if (todos.length > pacotes.length) warnings.push(`Só os primeiros ${MAX_COMPONENTES_OSV} componentes com \`purl\` foram consultados no OSV.`);
    const findings = [...achados.values()];
    if (findings.length > MAX_FINDINGS_PER_IMPORT) warnings.push(`O OSV apontou ${findings.length} achados; só os primeiros ${MAX_FINDINGS_PER_IMPORT} foram importados.`);
    return { ...report, findings: findings.slice(0, MAX_FINDINGS_PER_IMPORT), warnings };
  }
}
