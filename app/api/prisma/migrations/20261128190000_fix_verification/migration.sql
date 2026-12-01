-- AlterTable
ALTER TABLE `Vulnerability` ADD COLUMN `fixVerifiedAt` DATETIME(3) NULL,
    ADD COLUMN `fixVerifiedByImportId` VARCHAR(191) NULL;
