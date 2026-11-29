-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(30) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `roleId` VARCHAR(30) NOT NULL,
    `status` ENUM('ACTIVE', 'SUSPENDED', 'INVITED') NOT NULL DEFAULT 'ACTIVE',
    `avatarId` VARCHAR(30) NULL,
    `totpEnabled` BOOLEAN NOT NULL DEFAULT false,
    `totpSecretEnc` VARCHAR(255) NULL,
    `recoveryCodes` JSON NULL,
    `failedLoginCount` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `passwordChangedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_roleId_idx`(`roleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `description` VARCHAR(255) NULL,
    `permissions` JSON NOT NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(30) NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `userId` VARCHAR(30) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `twoFactorOk` BOOLEAN NOT NULL DEFAULT false,
    `ipHash` CHAR(64) NULL,
    `userAgent` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sessions_tokenHash_key`(`tokenHash`),
    INDEX `sessions_userId_idx`(`userId`),
    INDEX `sessions_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auth_tokens` (
    `id` VARCHAR(30) NOT NULL,
    `type` ENUM('PASSWORD_RESET', 'INVITE') NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `roleId` VARCHAR(30) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `auth_tokens_tokenHash_key`(`tokenHash`),
    INDEX `auth_tokens_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rate_limits` (
    `key` VARCHAR(191) NOT NULL,
    `count` INTEGER NOT NULL,
    `windowStart` DATETIME(3) NOT NULL,

    INDEX `rate_limits_windowStart_idx`(`windowStart`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `action` VARCHAR(80) NOT NULL,
    `entityType` VARCHAR(40) NULL,
    `entityId` VARCHAR(30) NULL,
    `summary` VARCHAR(255) NULL,
    `meta` JSON NULL,
    `ipHash` CHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `audit_logs_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `audit_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pages` (
    `id` VARCHAR(30) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `template` ENUM('HOME', 'STANDARD', 'SERVICE', 'FORM', 'LEGAL') NOT NULL DEFAULT 'STANDARD',
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `parentId` VARCHAR(30) NULL,
    `isServicePage` BOOLEAN NOT NULL DEFAULT false,
    `serviceIcon` VARCHAR(60) NULL,
    `serviceSummary` VARCHAR(200) NULL,
    `serviceOrder` INTEGER NOT NULL DEFAULT 0,
    `includeInSitemap` BOOLEAN NOT NULL DEFAULT true,
    `publishedRevisionId` VARCHAR(30) NULL,
    `publishedAt` DATETIME(3) NULL,
    `hasUnpublishedChanges` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `updatedById` VARCHAR(30) NULL,

    UNIQUE INDEX `pages_slug_key`(`slug`),
    UNIQUE INDEX `pages_publishedRevisionId_key`(`publishedRevisionId`),
    INDEX `pages_status_idx`(`status`),
    INDEX `pages_isServicePage_serviceOrder_idx`(`isServicePage`, `serviceOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `page_sections` (
    `id` VARCHAR(30) NOT NULL,
    `pageId` VARCHAR(30) NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `variant` VARCHAR(40) NOT NULL,
    `sortOrder` INTEGER NOT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `anchor` VARCHAR(60) NULL,
    `envelope` JSON NOT NULL,
    `data` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `page_sections_pageId_sortOrder_idx`(`pageId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `page_revisions` (
    `id` VARCHAR(30) NOT NULL,
    `pageId` VARCHAR(30) NOT NULL,
    `snapshot` JSON NOT NULL,
    `note` VARCHAR(160) NULL,
    `createdById` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `page_revisions_pageId_createdAt_idx`(`pageId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `posts` (
    `id` VARCHAR(30) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `excerpt` VARCHAR(300) NULL,
    `coverId` VARCHAR(30) NULL,
    `body` JSON NOT NULL,
    `readingMins` INTEGER NOT NULL DEFAULT 1,
    `status` ENUM('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `publishedAt` DATETIME(3) NULL,
    `authorId` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `posts_slug_key`(`slug`),
    INDEX `posts_status_publishedAt_idx`(`status`, `publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_revisions` (
    `id` VARCHAR(30) NOT NULL,
    `postId` VARCHAR(30) NOT NULL,
    `snapshot` JSON NOT NULL,
    `createdById` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `post_revisions_postId_createdAt_idx`(`postId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_categories` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `description` VARCHAR(300) NULL,

    UNIQUE INDEX `post_categories_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_category_links` (
    `postId` VARCHAR(30) NOT NULL,
    `categoryId` VARCHAR(30) NOT NULL,

    PRIMARY KEY (`postId`, `categoryId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_tags` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `slug` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `post_tags_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_tag_links` (
    `postId` VARCHAR(30) NOT NULL,
    `tagId` VARCHAR(30) NOT NULL,

    PRIMARY KEY (`postId`, `tagId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `menus` (
    `key` VARCHAR(40) NOT NULL,
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,

    UNIQUE INDEX `menus_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `menu_items` (
    `id` VARCHAR(30) NOT NULL,
    `menuId` VARCHAR(30) NOT NULL,
    `parentId` VARCHAR(30) NULL,
    `label` VARCHAR(80) NOT NULL,
    `link` JSON NOT NULL,
    `description` VARCHAR(140) NULL,
    `icon` VARCHAR(60) NULL,
    `sortOrder` INTEGER NOT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,

    INDEX `menu_items_menuId_parentId_sortOrder_idx`(`menuId`, `parentId`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media` (
    `id` VARCHAR(30) NOT NULL,
    `kind` ENUM('IMAGE', 'SVG', 'DOCUMENT') NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `originalName` VARCHAR(191) NOT NULL,
    `mime` VARCHAR(80) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `variants` JSON NULL,
    `blurDataUrl` TEXT NULL,
    `alt` VARCHAR(200) NULL,
    `caption` VARCHAR(300) NULL,
    `folder` VARCHAR(60) NOT NULL DEFAULT 'general',
    `checksum` CHAR(64) NOT NULL,
    `uploadedById` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `media_folder_createdAt_idx`(`folder`, `createdAt`),
    INDEX `media_checksum_idx`(`checksum`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `private_files` (
    `id` VARCHAR(30) NOT NULL,
    `path` VARCHAR(255) NOT NULL,
    `mime` VARCHAR(80) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `checksum` CHAR(64) NOT NULL,
    `ownerType` VARCHAR(40) NOT NULL,
    `ownerId` VARCHAR(30) NOT NULL,
    `purpose` VARCHAR(40) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `private_files_ownerType_ownerId_idx`(`ownerType`, `ownerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `seo_meta` (
    `id` VARCHAR(30) NOT NULL,
    `pageId` VARCHAR(30) NULL,
    `postId` VARCHAR(30) NULL,
    `categoryId` VARCHAR(30) NULL,
    `metaTitle` VARCHAR(70) NULL,
    `metaDescription` VARCHAR(170) NULL,
    `focusKeyword` VARCHAR(80) NULL,
    `canonicalUrl` VARCHAR(255) NULL,
    `robotsIndex` BOOLEAN NOT NULL DEFAULT true,
    `robotsFollow` BOOLEAN NOT NULL DEFAULT true,
    `ogTitle` VARCHAR(95) NULL,
    `ogDescription` VARCHAR(200) NULL,
    `ogImageId` VARCHAR(30) NULL,
    `twitterCard` VARCHAR(30) NOT NULL DEFAULT 'summary_large_image',
    `schemaType` VARCHAR(40) NULL,
    `schemaExtra` JSON NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `seo_meta_pageId_key`(`pageId`),
    UNIQUE INDEX `seo_meta_postId_key`(`postId`),
    UNIQUE INDEX `seo_meta_categoryId_key`(`categoryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `redirects` (
    `id` VARCHAR(30) NOT NULL,
    `fromPath` VARCHAR(191) NOT NULL,
    `toPath` VARCHAR(255) NOT NULL,
    `statusCode` INTEGER NOT NULL DEFAULT 301,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `hits` INTEGER NOT NULL DEFAULT 0,
    `lastHitAt` DATETIME(3) NULL,
    `note` VARCHAR(160) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `redirects_fromPath_key`(`fromPath`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `not_found_logs` (
    `path` VARCHAR(191) NOT NULL,
    `hits` INTEGER NOT NULL DEFAULT 1,
    `referrer` VARCHAR(255) NULL,
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolved` BOOLEAN NOT NULL DEFAULT false,

    INDEX `not_found_logs_hits_idx`(`hits`),
    PRIMARY KEY (`path`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_settings` (
    `group` VARCHAR(40) NOT NULL,
    `data` JSON NOT NULL,
    `updatedById` VARCHAR(30) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`group`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inquiries` (
    `id` VARCHAR(30) NOT NULL,
    `type` ENUM('CONTACT', 'CONSULTATION', 'QUICK_JOB_DEMAND') NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(40) NULL,
    `company` VARCHAR(160) NULL,
    `subject` VARCHAR(200) NULL,
    `service` VARCHAR(80) NULL,
    `message` TEXT NOT NULL,
    `sourcePath` VARCHAR(191) NULL,
    `status` ENUM('NEW', 'IN_PROGRESS', 'QUOTED', 'WON', 'LOST', 'SPAM', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `assignedToId` VARCHAR(30) NULL,
    `ipHash` CHAR(64) NULL,
    `userAgent` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `inquiries_type_status_createdAt_idx`(`type`, `status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_orders` (
    `id` VARCHAR(30) NOT NULL,
    `referenceNo` VARCHAR(30) NOT NULL,
    `clientReference` VARCHAR(80) NULL,
    `companyName` VARCHAR(160) NOT NULL,
    `orderDate` DATE NOT NULL,
    `country` VARCHAR(60) NOT NULL,
    `city` VARCHAR(120) NULL,
    `contactPerson` VARCHAR(120) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(40) NOT NULL,
    `conditions` JSON NOT NULL,
    `totalQuantity` INTEGER NOT NULL,
    `status` ENUM('NEW', 'IN_PROGRESS', 'QUOTED', 'WON', 'LOST', 'SPAM', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `assignedToId` VARCHAR(30) NULL,
    `pdfFileId` VARCHAR(30) NULL,
    `ipHash` CHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `job_orders_referenceNo_key`(`referenceNo`),
    INDEX `job_orders_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_order_items` (
    `id` VARCHAR(30) NOT NULL,
    `jobOrderId` VARCHAR(30) NOT NULL,
    `category` VARCHAR(60) NOT NULL,
    `profession` VARCHAR(120) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `salary` VARCHAR(120) NOT NULL,
    `ageRequirement` VARCHAR(60) NULL,
    `visaProfession` VARCHAR(120) NULL,
    `projectReference` VARCHAR(120) NULL,
    `tradeTestCentre` VARCHAR(120) NULL,
    `experience` VARCHAR(60) NULL,
    `visaArrangement` VARCHAR(60) NULL,
    `deploymentPeriod` VARCHAR(60) NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL,

    INDEX `job_order_items_jobOrderId_idx`(`jobOrderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `candidate_applications` (
    `id` VARCHAR(30) NOT NULL,
    `fullName` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(40) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `position` VARCHAR(80) NOT NULL,
    `country` VARCHAR(60) NULL,
    `experience` VARCHAR(40) NULL,
    `message` TEXT NULL,
    `cvFileId` VARCHAR(30) NOT NULL,
    `status` ENUM('NEW', 'SCREENING', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'DEPLOYED', 'REJECTED', 'ON_HOLD', 'SPAM') NOT NULL DEFAULT 'NEW',
    `rating` INTEGER NULL,
    `assignedToId` VARCHAR(30) NULL,
    `ipHash` CHAR(64) NULL,
    `source` VARCHAR(40) NOT NULL DEFAULT 'cv-form',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `candidate_applications_status_position_createdAt_idx`(`status`, `position`, `createdAt`),
    INDEX `candidate_applications_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lead_activities` (
    `id` VARCHAR(30) NOT NULL,
    `leadType` VARCHAR(30) NOT NULL,
    `leadId` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `action` VARCHAR(40) NOT NULL,
    `body` TEXT NULL,
    `meta` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `lead_activities_leadType_leadId_createdAt_idx`(`leadType`, `leadId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_logs` (
    `id` VARCHAR(30) NOT NULL,
    `template` VARCHAR(60) NOT NULL,
    `toAddress` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(200) NOT NULL,
    `status` ENUM('QUEUED', 'SENT', 'FAILED', 'GAVE_UP') NOT NULL DEFAULT 'QUEUED',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `lastError` VARCHAR(500) NULL,
    `payload` JSON NOT NULL,
    `attachmentFileIds` JSON NULL,
    `relatedType` VARCHAR(30) NULL,
    `relatedId` VARCHAR(30) NULL,
    `nextAttemptAt` DATETIME(3) NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `email_logs_status_nextAttemptAt_idx`(`status`, `nextAttemptAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pages` ADD CONSTRAINT `pages_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `pages`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pages` ADD CONSTRAINT `pages_publishedRevisionId_fkey` FOREIGN KEY (`publishedRevisionId`) REFERENCES `page_revisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `page_sections` ADD CONSTRAINT `page_sections_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `page_revisions` ADD CONSTRAINT `page_revisions_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `posts` ADD CONSTRAINT `posts_coverId_fkey` FOREIGN KEY (`coverId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_revisions` ADD CONSTRAINT `post_revisions_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_category_links` ADD CONSTRAINT `post_category_links_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_category_links` ADD CONSTRAINT `post_category_links_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `post_categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_tag_links` ADD CONSTRAINT `post_tag_links_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_tag_links` ADD CONSTRAINT `post_tag_links_tagId_fkey` FOREIGN KEY (`tagId`) REFERENCES `post_tags`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `menu_items` ADD CONSTRAINT `menu_items_menuId_fkey` FOREIGN KEY (`menuId`) REFERENCES `menus`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `menu_items` ADD CONSTRAINT `menu_items_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `menu_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `seo_meta` ADD CONSTRAINT `seo_meta_pageId_fkey` FOREIGN KEY (`pageId`) REFERENCES `pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `seo_meta` ADD CONSTRAINT `seo_meta_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `seo_meta` ADD CONSTRAINT `seo_meta_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `post_categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_order_items` ADD CONSTRAINT `job_order_items_jobOrderId_fkey` FOREIGN KEY (`jobOrderId`) REFERENCES `job_orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
