/**
 * sbom-osv.service.test.ts — SBOM sem `vulnerabilities` consulta o OSV (CODE-FUT-02).
 *
 *   OSV-01  componente afetado vira achado SCA com o MESMO fingerprint do parser (CVE, nota, correção)
 *   OSV-02  SBOM que já traz `vulnerabilities` (ou SARIF) volta igual, sem chamar o OSV
 *   OSV-03  OSV fora do ar: importa só os componentes, com o motivo no aviso
 *   OSV-04  sem purl com versão de ecossistema coberto: nem chama o OSV
 *   OSV-05  mais de MAX_AVISOS_OSV avisos: detalha só o limite e avisa
 *
 * O cliente do OSV é falso (mock deliberado de teste); o formato das respostas
 * é o real do osv.dev (querybatch e /vulns/:id).
 */

import { parseCodeReport, AVISO_SBOM_SEM_VULNERABILIDADES } from "../../src/utils/code-import.util";
import { SbomOsvService, MAX_AVISOS_OSV } from "../../src/services/sbom-osv.service";
import { FonteIndisponivel, type ConsultaOsv } from "../../src/services/threat-intel/fontes";
import { avisoDoOsv } from "../../src/utils/threat-intel.util";

const LODASH = "pkg:npm/lodash@4.17.15";

/** Aviso real do OSV para o lodash (resumido): GHSA com alias de CVE, vetor 3.1 e correção. */
const GHSA_LODASH = {
  id: "GHSA-35jh-r3h4-6jhm",
  summary: "Command Injection in lodash",
  details: "lodash versions prior to 4.17.21 are vulnerable to Command Injection via the template function.",
  aliases: ["CVE-2021-23337"],
  severity: [{ type: "CVSS_V3", score: "CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H" }],
  database_specific: { severity: "HIGH", cwe_ids: ["CWE-94"] },
  affected: [{ package: { ecosystem: "npm", name: "lodash" }, ranges: [{ type: "SEMVER", events: [{ introduced: "0" }, { fixed: "4.17.21" }] }] }],
};

function sbom(componentes: object[], vulnerabilities?: object[]): string {
  return JSON.stringify({
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    metadata: { tools: { components: [{ name: "syft", version: "1.0.0" }] } },
    components: componentes,
    ...(vulnerabilities ? { vulnerabilities } : {}),
  });
}

function fontesFalsas(respostas: Record<string, string[]>, avisos: Record<string, unknown> = { [GHSA_LODASH.id]: GHSA_LODASH }) {
  const consultas: ConsultaOsv[][] = [];
  const detalhados: string[] = [];
  return {
    consultas,
    detalhados,
    fontes: {
      osvLote: async (lote: ConsultaOsv[]) => {
        consultas.push(lote);
        return lote.map((c) => respostas[`${c.name}@${c.version}`] ?? []);
      },
      osvAviso: async (id: string) => {
        detalhados.push(id);
        const bruto = avisos[id];
        const aviso = bruto ? avisoDoOsv(bruto) : null;
        return aviso ? { aviso, bruto } : null;
      },
    },
  };
}

describe("SbomOsvService (CODE-FUT-02)", () => {
  it("OSV-01 componente afetado vira achado com o mesmo fingerprint do parser", async () => {
    const falso = fontesFalsas({ "lodash@4.17.15": [GHSA_LODASH.id] });
    const lido = parseCodeReport(
      sbom([
        { "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH },
        { "bom-ref": "pkg:npm/left-pad@1.3.0", name: "left-pad", version: "1.3.0", purl: "pkg:npm/left-pad@1.3.0" },
      ]),
    );
    expect(lido.findings).toHaveLength(0);

    const r = await new SbomOsvService(falso.fontes).enriquecer(lido);

    expect(falso.consultas[0]).toEqual([
      { ecosystem: "npm", name: "lodash", version: "4.17.15" },
      { ecosystem: "npm", name: "left-pad", version: "1.3.0" },
    ]);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({
      category: "SCA",
      advisoryId: "CVE-2021-23337",
      title: "CVE-2021-23337 em lodash@4.17.15",
      packageName: "lodash",
      packageVersion: "4.17.15",
      purl: LODASH,
      severity: "HIGH",
      cvssScore: 7.2,
      cweId: "94",
      fixedVersion: "4.17.21",
      recommendation: "Atualize lodash para 4.17.21 ou superior.",
      helpUri: "https://osv.dev/vulnerability/GHSA-35jh-r3h4-6jhm",
    });
    expect(r.warnings).not.toContain(AVISO_SBOM_SEM_VULNERABILIDADES);
    expect(r.warnings.join(" ")).toMatch(/consultadas no OSV .* 2 componente/);

    // O mesmo achado vindo de um SBOM que já traz a CVE tem o mesmo fingerprint: a reimportação casa.
    const comVulns = parseCodeReport(
      sbom([{ "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH }], [
        { id: "CVE-2021-23337", ratings: [{ severity: "high" }], affects: [{ ref: LODASH }] },
      ]),
    );
    expect(r.findings[0].fingerprint).toBe(comVulns.findings[0].fingerprint);
  });

  it("OSV-02 relatório que já traz vulnerabilidades volta igual, sem chamar o OSV", async () => {
    const falso = fontesFalsas({});
    const lido = parseCodeReport(sbom([{ "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH }], []));
    const r = await new SbomOsvService(falso.fontes).enriquecer(lido);
    expect(r).toBe(lido);
    expect(falso.consultas).toHaveLength(0);
  });

  it("OSV-03 OSV fora do ar: só os componentes, com o motivo", async () => {
    const fontes = {
      osvLote: async () => {
        throw new FonteIndisponivel("OSV", "falha de rede");
      },
      osvAviso: async () => null,
    };
    const lido = parseCodeReport(sbom([{ "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH }]));
    const r = await new SbomOsvService(fontes).enriquecer(lido);
    expect(r.findings).toHaveLength(0);
    expect(r.componentsCount).toBe(1);
    expect(r.warnings).toContain(AVISO_SBOM_SEM_VULNERABILIDADES);
    expect(r.warnings.join(" ")).toContain("Não foi possível consultar o OSV (OSV: falha de rede)");
  });

  it("OSV-04 sem purl com versão de ecossistema coberto: nem chama o OSV", async () => {
    const falso = fontesFalsas({});
    const lido = parseCodeReport(
      sbom([
        { "bom-ref": "a", name: "openssl", version: "3.0.1", purl: "pkg:deb/debian/openssl@3.0.1" },
        { "bom-ref": "b", name: "semversao", purl: "pkg:npm/semversao" },
        { "bom-ref": "c", name: "sem-purl", version: "1.0.0" },
      ]),
    );
    const r = await new SbomOsvService(falso.fontes).enriquecer(lido);
    expect(falso.consultas).toHaveLength(0);
    expect(r.findings).toHaveLength(0);
    expect(r.warnings.join(" ")).toMatch(/Nenhum componente tem `purl` com versão/);
  });

  it("OSV-05 detalha no máximo MAX_AVISOS_OSV avisos e avisa", async () => {
    const ids = Array.from({ length: MAX_AVISOS_OSV + 5 }, (_, i) => `GHSA-0000-0000-${String(i).padStart(4, "0")}`);
    const falso = fontesFalsas({ "lodash@4.17.15": ids }, {});
    const lido = parseCodeReport(sbom([{ "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH }]));
    const r = await new SbomOsvService(falso.fontes).enriquecer(lido);
    expect(falso.detalhados).toHaveLength(MAX_AVISOS_OSV);
    expect(r.warnings.join(" ")).toContain(`só os primeiros ${MAX_AVISOS_OSV} foram detalhados`);
  });
});
