/**
 * sbom-osv.test.ts — importação de SBOM sem `vulnerabilities` com consulta ao
 * OSV (CODE-FUT-02), pelo CodeScanService real e banco real. Só o cliente do
 * OSV é falso (mock deliberado de teste: a suíte não sai para a internet).
 *
 *   SBOM-OSV-01  achado do OSV é gravado como SCA, com o aviso de origem na importação
 *   SBOM-OSV-02  reimportar o mesmo SBOM: o achado continua (persisted), não duplica
 */

import { cleanDatabase } from "../setup";
import { prisma } from "../../src/database/prisma.database";
import { seedUser } from "../fixtures/users.fixture";
import { seedPlan } from "../fixtures/plans.fixture";
import { seedCompany } from "../fixtures/companies.fixture";
import { seedApplication } from "../fixtures/applications.fixture";
import { seedProject } from "../fixtures/projects.fixture";
import { CodeScanRepository } from "../../src/repositories/code-scan.repository";
import { ProjectRepository } from "../../src/repositories/project.repository";
import { ProjectMemberRepository } from "../../src/repositories/project-member.repository";
import { VulnerabilityRepository } from "../../src/repositories/vulnerability.repository";
import { AuditLogRepository } from "../../src/repositories/audit-log.repository";
import { ApplicationRepository } from "../../src/repositories/application.repository";
import { CodeScanService } from "../../src/services/code-scan.service";
import { SbomOsvService } from "../../src/services/sbom-osv.service";
import { makeSlaPolicyService } from "../../src/factories/sla-policy.factory";
import { avisoDoOsv } from "../../src/utils/threat-intel.util";

const LODASH = "pkg:npm/lodash@4.17.15";
const GHSA = {
  id: "GHSA-35jh-r3h4-6jhm",
  summary: "Command Injection in lodash",
  aliases: ["CVE-2021-23337"],
  severity: [{ type: "CVSS_V3", score: "CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:H/I:H/A:H" }],
  affected: [{ package: { ecosystem: "npm", name: "lodash" }, ranges: [{ events: [{ introduced: "0" }, { fixed: "4.17.21" }] }] }],
};

function servico(): CodeScanService {
  const osv = new SbomOsvService({
    osvLote: async (lote) => lote.map((c) => (c.name === "lodash" ? [GHSA.id] : [])),
    osvAviso: async () => ({ aviso: avisoDoOsv(GHSA)!, bruto: GHSA }),
  });
  return new CodeScanService(
    new CodeScanRepository(prisma),
    new ProjectRepository(prisma),
    new ProjectMemberRepository(prisma),
    new VulnerabilityRepository(prisma),
    new AuditLogRepository(prisma),
    makeSlaPolicyService(),
    new ApplicationRepository(prisma),
    undefined,
    osv,
  );
}

const arquivo = () => ({
  buffer: Buffer.from(
    JSON.stringify({
      bomFormat: "CycloneDX",
      specVersion: "1.6",
      metadata: { tools: { components: [{ name: "syft", version: "1.0.0" }] } },
      components: [{ "bom-ref": LODASH, name: "lodash", version: "4.17.15", purl: LODASH }],
    }),
  ),
  originalName: "sbom.syft.json",
});

describe("Importação de SBOM com consulta ao OSV (CODE-FUT-02)", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("SBOM-OSV-01/02 grava o achado do OSV e a reimportação casa pelo fingerprint", async () => {
    const plano = await seedPlan({ name: "Plano OSV" });
    const empresa = await seedCompany({ name: "Empresa OSV", planId: plano.id });
    const app = await seedApplication({ name: "App OSV", companyId: empresa.id });
    const projeto = await seedProject({ name: "Projeto OSV", applicationId: app.id, companyId: empresa.id });
    const admin = await seedUser({ name: "Admin", email: "admin@osv.test", password: "Senha@123456", role: "ADMIN" });
    const ator = { userId: admin.id, role: "ADMIN" as const };

    const primeira = await servico().importReport(ator, projeto.id, arquivo());
    expect(primeira).toMatchObject({ format: "CYCLONEDX", toolName: "syft", totalFindings: 1, newFindings: 1, componentsCount: 1 });
    expect(primeira.warningMessage).toMatch(/consultadas no OSV/);

    const [achado] = await prisma.codeFinding.findMany({ where: { importId: primeira.id } });
    expect(achado).toMatchObject({ category: "SCA", advisoryId: "CVE-2021-23337", packageName: "lodash", fixedVersion: "4.17.21", companyId: empresa.id });

    const segunda = await servico().importReport(ator, projeto.id, arquivo());
    expect(segunda).toMatchObject({ totalFindings: 1, newFindings: 0, persistedFindings: 1, resolvedFindings: 0 });
  });
});
