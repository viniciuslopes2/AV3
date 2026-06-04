-- CreateTable
CREATE TABLE `MudancaStatus` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `status` ENUM('EM_PRODUCAO', 'EM_TESTE', 'FINALIZADO') NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `aeronaveId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MudancaStatus` ADD CONSTRAINT `MudancaStatus_aeronaveId_fkey` FOREIGN KEY (`aeronaveId`) REFERENCES `Aeronave`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
