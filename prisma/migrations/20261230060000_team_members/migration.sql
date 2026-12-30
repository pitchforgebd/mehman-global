-- CreateTable
CREATE TABLE `team_members` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `designation` VARCHAR(80) NOT NULL,
    `photoMediaId` VARCHAR(30) NULL,
    `photoAlt` VARCHAR(200) NULL,
    `showOnHome` BOOLEAN NOT NULL DEFAULT true,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `team_members_sortOrder_idx`(`sortOrder`),
    INDEX `team_members_photoMediaId_idx`(`photoMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_photoMediaId_fkey` FOREIGN KEY (`photoMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
