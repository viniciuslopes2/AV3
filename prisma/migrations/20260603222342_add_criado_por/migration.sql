-- AlterTable
ALTER TABLE `aeronave` ADD COLUMN `criadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `relatorio` ADD COLUMN `criadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `teste` ADD COLUMN `criadoPorId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Aeronave` ADD CONSTRAINT `Aeronave_criadoPorId_fkey` FOREIGN KEY (`criadoPorId`) REFERENCES `Funcionario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Teste` ADD CONSTRAINT `Teste_criadoPorId_fkey` FOREIGN KEY (`criadoPorId`) REFERENCES `Funcionario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Relatorio` ADD CONSTRAINT `Relatorio_criadoPorId_fkey` FOREIGN KEY (`criadoPorId`) REFERENCES `Funcionario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
