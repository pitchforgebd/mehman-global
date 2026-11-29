-- AlterTable
ALTER TABLE `post_categories` ADD COLUMN `sortOrder` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `posts` ADD COLUMN `bylineName` VARCHAR(80) NULL,
    ADD COLUMN `bylineRole` VARCHAR(80) NULL;
