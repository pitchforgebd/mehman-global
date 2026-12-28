-- AlterTable
ALTER TABLE `countries` ADD COLUMN `imageAlt` VARCHAR(200) NULL,
    ADD COLUMN `imageMediaId` VARCHAR(30) NULL,
    ADD COLUMN `longDescription` JSON NULL,
    ADD COLUMN `seoDescription` VARCHAR(200) NULL,
    ADD COLUMN `seoTitle` VARCHAR(120) NULL,
    ADD COLUMN `shortDescription` VARCHAR(300) NULL,
    ADD COLUMN `slug` VARCHAR(120) NULL;

-- CreateTable
CREATE TABLE `service_details` (
    `id` VARCHAR(30) NOT NULL,
    `pageId` VARCHAR(30) NOT NULL,
    `category` VARCHAR(80) NULL,
    `subtitle` VARCHAR(160) NULL,
    `shortDescription` VARCHAR(300) NULL,
    `longDescription` JSON NULL,
    `imageMediaId` VARCHAR(30) NULL,
    `imageAlt` VARCHAR(200) NULL,
    `showOnHome` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `service_details_pageId_key`(`pageId`),
    INDEX `service_details_imageMediaId_idx`(`imageMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `countries_slug_key` ON `countries`(`slug`);

-- CreateIndex
CREATE INDEX `countries_imageMediaId_idx` ON `countries`(`imageMediaId`);

-- AddForeignKey
ALTER TABLE `service_details` ADD CONSTRAINT `service_details_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_details` ADD CONSTRAINT `service_details_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `countries` ADD CONSTRAINT `countries_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
