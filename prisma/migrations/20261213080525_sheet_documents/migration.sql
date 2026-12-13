-- CreateTable
CREATE TABLE `sheet_documents` (
    `id` VARCHAR(30) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `docDate` DATE NOT NULL,
    `sourceFormat` ENUM('CSV', 'XLSX') NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `sheets` JSON NOT NULL,
    `sheetCount` INTEGER NOT NULL,
    `rowCount` INTEGER NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `createdById` VARCHAR(30) NULL,
    `updatedById` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `sheet_documents_docDate_idx`(`docDate`),
    INDEX `sheet_documents_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
