-- F5: correção verificada por scan DAST REAL do mesmo alvo (ver FILA-FUT-01).
ALTER TABLE `Vulnerability` ADD COLUMN `fixVerifiedByDastScanId` VARCHAR(191) NULL;
