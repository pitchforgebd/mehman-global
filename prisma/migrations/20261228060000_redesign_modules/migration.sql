-- AlterTable
ALTER TABLE `candidate_applications` ADD COLUMN `preferredCountry` VARCHAR(60) NULL;

-- AlterTable
ALTER TABLE `clients` ADD COLUMN `longDescription` JSON NULL,
    ADD COLUMN `seoDescription` VARCHAR(200) NULL,
    ADD COLUMN `seoTitle` VARCHAR(120) NULL,
    ADD COLUMN `shortDescription` VARCHAR(300) NULL,
    ADD COLUMN `slug` VARCHAR(120) NULL;

-- AlterTable
ALTER TABLE `gallery_images` ADD COLUMN `showOnHome` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `size` ENUM('NORMAL', 'WIDE', 'LARGE') NOT NULL DEFAULT 'NORMAL';

-- CreateTable
CREATE TABLE `hero_slides` (
    `id` VARCHAR(30) NOT NULL,
    `imageMediaId` VARCHAR(30) NOT NULL,
    `imageAlt` VARCHAR(200) NOT NULL,
    `title` VARCHAR(90) NOT NULL,
    `text` VARCHAR(260) NOT NULL,
    `buttons` JSON NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `hero_slides_sortOrder_idx`(`sortOrder`),
    INDEX `hero_slides_imageMediaId_idx`(`imageMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `welcome_popups` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `desktopMediaId` VARCHAR(30) NOT NULL,
    `mobileMediaId` VARCHAR(30) NULL,
    `imageAlt` VARCHAR(300) NOT NULL,
    `link` VARCHAR(255) NULL,
    `startsAt` DATETIME(3) NULL,
    `endsAt` DATETIME(3) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isVisible` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `welcome_popups_sortOrder_idx`(`sortOrder`),
    INDEX `welcome_popups_desktopMediaId_idx`(`desktopMediaId`),
    INDEX `welcome_popups_mobileMediaId_idx`(`mobileMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `offerings` (
    `id` VARCHAR(30) NOT NULL,
    `kind` ENUM('JOB_CATEGORY', 'EMPLOYER_SOLUTION') NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `title` VARCHAR(80) NOT NULL,
    `imageMediaId` VARCHAR(30) NULL,
    `imageAlt` VARCHAR(200) NULL,
    `shortDescription` VARCHAR(300) NOT NULL,
    `longDescription` JSON NULL,
    `showOnHome` BOOLEAN NOT NULL DEFAULT false,
    `seoTitle` VARCHAR(120) NULL,
    `seoDescription` VARCHAR(200) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `offerings_kind_sortOrder_idx`(`kind`, `sortOrder`),
    INDEX `offerings_imageMediaId_idx`(`imageMediaId`),
    UNIQUE INDEX `offerings_kind_slug_key`(`kind`, `slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `countries` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `isoCode` VARCHAR(2) NULL,
    `flagMediaId` VARCHAR(30) NULL,
    `group` ENUM('ACTIVE', 'MORE') NOT NULL DEFAULT 'MORE',
    `cities` VARCHAR(200) NULL,
    `work` VARCHAR(200) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `countries_name_key`(`name`),
    INDEX `countries_group_sortOrder_idx`(`group`, `sortOrder`),
    INDEX `countries_flagMediaId_idx`(`flagMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `candidate_applications_preferredCountry_idx` ON `candidate_applications`(`preferredCountry`);

-- CreateIndex
CREATE UNIQUE INDEX `clients_slug_key` ON `clients`(`slug`);

-- AddForeignKey
ALTER TABLE `hero_slides` ADD CONSTRAINT `hero_slides_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `welcome_popups` ADD CONSTRAINT `welcome_popups_desktopMediaId_fkey` FOREIGN KEY (`desktopMediaId`) REFERENCES `media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `welcome_popups` ADD CONSTRAINT `welcome_popups_mobileMediaId_fkey` FOREIGN KEY (`mobileMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offerings` ADD CONSTRAINT `offerings_imageMediaId_fkey` FOREIGN KEY (`imageMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `countries` ADD CONSTRAINT `countries_flagMediaId_fkey` FOREIGN KEY (`flagMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
