# 05 — Database Schema (MySQL + Prisma 7)

## 1. Setup

```ts
// prisma.config.ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: env("DATABASE_URL") },
});
```

```ts
// src/server/db.ts
import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env } from "@/env";

const adapter = new PrismaMariaDb({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: env.DB_CONNECTION_LIMIT, // default 5 — shared hosts cap connections
});

const g = globalThis as unknown as { __db?: PrismaClient };
export const db = g.__db ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") g.__db = db;
```

> Verify exact Prisma 7 import paths/config keys against the official docs during Phase 0 and record them in `DECISIONS.md`.

Conventions: table names snake_case via `@@map`, ids are `cuid()` strings (`VarChar(30)`), all timestamps UTC, `utf8mb4_unicode_ci`.

## 2. Schema

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "mysql"
}

// ───────────────────────────── Auth & RBAC ─────────────────────────────

model User {
  id                String    @id @default(cuid()) @db.VarChar(30)
  email             String    @unique @db.VarChar(191)
  name              String    @db.VarChar(120)
  passwordHash      String    @db.VarChar(255)
  roleId            String    @db.VarChar(30)
  role              Role      @relation(fields: [roleId], references: [id])
  status            UserStatus @default(ACTIVE)
  avatarId          String?   @db.VarChar(30)
  totpEnabled       Boolean   @default(false)
  totpSecretEnc     String?   @db.VarChar(255)       // AES-256-GCM
  recoveryCodes     Json?                            // array of scrypt hashes
  failedLoginCount  Int       @default(0)
  lockedUntil       DateTime?
  lastLoginAt       DateTime?
  passwordChangedAt DateTime  @default(now())
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  sessions          Session[]
  auditLogs         AuditLog[]
  @@index([roleId])
  @@map("users")
}

enum UserStatus { ACTIVE SUSPENDED INVITED }

model Role {
  id          String   @id @default(cuid()) @db.VarChar(30)
  name        String   @unique @db.VarChar(60)
  description String?  @db.VarChar(255)
  permissions Json                                   // string[] of permission keys (see 07)
  isSystem    Boolean  @default(false)               // Super Admin cannot be edited/deleted
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  users       User[]
  @@map("roles")
}

model Session {
  id          String   @id @default(cuid()) @db.VarChar(30)
  tokenHash   String   @unique @db.Char(64)          // sha256(hex) of cookie token
  userId      String   @db.VarChar(30)
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt   DateTime                               // absolute expiry
  lastSeenAt  DateTime @default(now())               // idle timeout check
  twoFactorOk Boolean  @default(false)
  ipHash      String?  @db.Char(64)
  userAgent   String?  @db.VarChar(255)
  createdAt   DateTime @default(now())
  @@index([userId])
  @@index([expiresAt])
  @@map("sessions")
}

model AuthToken {                                     // password reset + user invites
  id         String        @id @default(cuid()) @db.VarChar(30)
  type       AuthTokenType
  tokenHash  String        @unique @db.Char(64)
  email      String        @db.VarChar(191)
  userId     String?       @db.VarChar(30)
  roleId     String?       @db.VarChar(30)          // for invites
  expiresAt  DateTime
  usedAt     DateTime?
  createdAt  DateTime      @default(now())
  @@index([email])
  @@map("auth_tokens")
}

enum AuthTokenType { PASSWORD_RESET INVITE }

model RateLimit {
  key         String   @id @db.VarChar(191)          // e.g. "login:ip:<hash>", "form:contact:<hash>"
  count       Int
  windowStart DateTime
  @@index([windowStart])
  @@map("rate_limits")
}

model AuditLog {
  id         String   @id @default(cuid()) @db.VarChar(30)
  userId     String?  @db.VarChar(30)
  user       User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  action     String   @db.VarChar(80)               // "page.publish", "user.role_change", "auth.login_failed" …
  entityType String?  @db.VarChar(40)
  entityId   String?  @db.VarChar(30)
  summary    String?  @db.VarChar(255)
  meta       Json?                                   // small diff / context, never secrets
  ipHash     String?  @db.Char(64)
  createdAt  DateTime @default(now())
  @@index([entityType, entityId])
  @@index([userId, createdAt])
  @@index([createdAt])
  @@map("audit_logs")
}

// ───────────────────────────── Content ─────────────────────────────

model Page {
  id                  String       @id @default(cuid()) @db.VarChar(30)
  title               String       @db.VarChar(160)
  slug                String       @unique @db.VarChar(191)   // "" for home, "about-us", …
  template            PageTemplate @default(STANDARD)
  status              PageStatus   @default(DRAFT)
  parentId            String?      @db.VarChar(30)            // breadcrumb parent
  parent              Page?        @relation("PageTree", fields: [parentId], references: [id], onDelete: SetNull)
  children            Page[]       @relation("PageTree")
  isServicePage       Boolean      @default(false)
  serviceIcon         String?      @db.VarChar(60)
  serviceSummary      String?      @db.VarChar(200)
  serviceOrder        Int          @default(0)
  includeInSitemap    Boolean      @default(true)
  publishedRevisionId String?      @unique @db.VarChar(30)
  publishedRevision   PageRevision? @relation("PublishedRevision", fields: [publishedRevisionId], references: [id], onDelete: SetNull)
  publishedAt         DateTime?
  hasUnpublishedChanges Boolean    @default(false)
  createdAt           DateTime     @default(now())
  updatedAt           DateTime     @updatedAt
  updatedById         String?      @db.VarChar(30)

  sections            PageSection[]
  revisions           PageRevision[] @relation("PageRevisions")
  seo                 SeoMeta?
  @@index([status])
  @@index([isServicePage, serviceOrder])
  @@map("pages")
}

enum PageTemplate { HOME STANDARD SERVICE FORM LEGAL }
enum PageStatus   { DRAFT PUBLISHED ARCHIVED }

model PageSection {
  id        String   @id @default(cuid()) @db.VarChar(30)
  pageId    String   @db.VarChar(30)
  page      Page     @relation(fields: [pageId], references: [id], onDelete: Cascade)
  type      String   @db.VarChar(40)
  variant   String   @db.VarChar(40)
  sortOrder Int
  isVisible Boolean  @default(true)
  anchor    String?  @db.VarChar(60)
  envelope  Json                                      // heading, theme, spacing
  data      Json                                      // validated by section zod schema
  updatedAt DateTime @updatedAt
  @@index([pageId, sortOrder])
  @@map("page_sections")
}

model PageRevision {
  id          String   @id @default(cuid()) @db.VarChar(30)
  pageId      String   @db.VarChar(30)
  page        Page     @relation("PageRevisions", fields: [pageId], references: [id], onDelete: Cascade)
  publishedOf Page?    @relation("PublishedRevision")
  snapshot    Json                                    // { title, sections[], seo }
  note        String?  @db.VarChar(160)
  createdById String?  @db.VarChar(30)
  createdAt   DateTime @default(now())
  @@index([pageId, createdAt])
  @@map("page_revisions")
}

model Post {
  id           String     @id @default(cuid()) @db.VarChar(30)
  title        String     @db.VarChar(200)
  slug         String     @unique @db.VarChar(191)
  excerpt      String?    @db.VarChar(300)
  coverId      String?    @db.VarChar(30)
  cover        Media?     @relation("PostCover", fields: [coverId], references: [id], onDelete: SetNull)
  body         Json
  readingMins  Int        @default(1)
  status       PostStatus @default(DRAFT)
  publishedAt  DateTime?
  authorId     String?    @db.VarChar(30)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  categories   PostCategoryOnPost[]
  tags         PostTagOnPost[]
  revisions    PostRevision[]
  seo          SeoMeta?
  @@index([status, publishedAt])
  @@map("posts")
}

enum PostStatus { DRAFT SCHEDULED PUBLISHED ARCHIVED }

model PostRevision {
  id          String   @id @default(cuid()) @db.VarChar(30)
  postId      String   @db.VarChar(30)
  post        Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  snapshot    Json
  createdById String?  @db.VarChar(30)
  createdAt   DateTime @default(now())
  @@index([postId, createdAt])
  @@map("post_revisions")
}

model PostCategory {
  id          String  @id @default(cuid()) @db.VarChar(30)
  name        String  @db.VarChar(80)
  slug        String  @unique @db.VarChar(100)
  description String? @db.VarChar(300)
  posts       PostCategoryOnPost[]
  seo         SeoMeta?
  @@map("post_categories")
}

model PostCategoryOnPost {
  postId     String @db.VarChar(30)
  categoryId String @db.VarChar(30)
  post       Post         @relation(fields: [postId], references: [id], onDelete: Cascade)
  category   PostCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  @@id([postId, categoryId])
  @@map("post_category_links")
}

model PostTag {
  id    String @id @default(cuid()) @db.VarChar(30)
  name  String @db.VarChar(60)
  slug  String @unique @db.VarChar(80)
  posts PostTagOnPost[]
  @@map("post_tags")
}

model PostTagOnPost {
  postId String @db.VarChar(30)
  tagId  String @db.VarChar(30)
  post   Post    @relation(fields: [postId], references: [id], onDelete: Cascade)
  tag    PostTag @relation(fields: [tagId], references: [id], onDelete: Cascade)
  @@id([postId, tagId])
  @@map("post_tag_links")
}

model Menu {
  id    String     @id @default(cuid()) @db.VarChar(30)
  key   String     @unique @db.VarChar(40)        // "header", "footer-services", "footer-quick"
  name  String     @db.VarChar(80)
  items MenuItem[]
  @@map("menus")
}

model MenuItem {
  id          String     @id @default(cuid()) @db.VarChar(30)
  menuId      String     @db.VarChar(30)
  menu        Menu       @relation(fields: [menuId], references: [id], onDelete: Cascade)
  parentId    String?    @db.VarChar(30)
  parent      MenuItem?  @relation("MenuTree", fields: [parentId], references: [id], onDelete: Cascade)
  children    MenuItem[] @relation("MenuTree")
  label       String     @db.VarChar(80)
  link        Json                                  // LinkValue or { kind: "none" }
  description String?    @db.VarChar(140)          // for mega-menu
  icon        String?    @db.VarChar(60)
  sortOrder   Int
  isVisible   Boolean    @default(true)
  @@index([menuId, parentId, sortOrder])
  @@map("menu_items")
}

// ───────────────────────────── Media ─────────────────────────────

model Media {
  id           String    @id @default(cuid()) @db.VarChar(30)
  kind         MediaKind
  fileName     String    @db.VarChar(191)          // stored random name
  originalName String    @db.VarChar(191)
  mime         String    @db.VarChar(80)
  sizeBytes    Int
  width        Int?
  height       Int?
  variants     Json?                                // [{ w: 640, file: "…-640.webp", bytes }]
  blurDataUrl  String?   @db.Text                  // tiny placeholder
  alt          String?   @db.VarChar(200)
  caption      String?   @db.VarChar(300)
  folder       String    @default("general") @db.VarChar(60)
  checksum     String    @db.Char(64)              // sha256, dedupe
  uploadedById String?   @db.VarChar(30)
  createdAt    DateTime  @default(now())
  postCovers   Post[]    @relation("PostCover")
  @@index([folder, createdAt])
  @@index([checksum])
  @@map("media")
}

enum MediaKind { IMAGE SVG DOCUMENT }

model PrivateFile {                                   // CVs, job-order attachments, generated PDFs
  id         String   @id @default(cuid()) @db.VarChar(30)
  path       String   @db.VarChar(255)              // relative to STORAGE_DIR/private
  mime       String   @db.VarChar(80)
  sizeBytes  Int
  checksum   String   @db.Char(64)
  ownerType  String   @db.VarChar(40)               // "candidate", "job_order"
  ownerId    String   @db.VarChar(30)
  purpose    String   @db.VarChar(40)               // "cv", "attachment", "job_order_pdf"
  createdAt  DateTime @default(now())
  @@index([ownerType, ownerId])
  @@map("private_files")
}

// ───────────────────────────── SEO ─────────────────────────────

model SeoMeta {
  id              String   @id @default(cuid()) @db.VarChar(30)
  pageId          String?  @unique @db.VarChar(30)
  page            Page?    @relation(fields: [pageId], references: [id], onDelete: Cascade)
  postId          String?  @unique @db.VarChar(30)
  post            Post?    @relation(fields: [postId], references: [id], onDelete: Cascade)
  categoryId      String?  @unique @db.VarChar(30)
  category        PostCategory? @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  metaTitle       String?  @db.VarChar(70)
  metaDescription String?  @db.VarChar(170)
  focusKeyword    String?  @db.VarChar(80)
  canonicalUrl    String?  @db.VarChar(255)
  robotsIndex     Boolean  @default(true)
  robotsFollow    Boolean  @default(true)
  ogTitle         String?  @db.VarChar(95)
  ogDescription   String?  @db.VarChar(200)
  ogImageId       String?  @db.VarChar(30)
  twitterCard     String   @default("summary_large_image") @db.VarChar(30)
  schemaType      String?  @db.VarChar(40)          // "WebPage", "AboutPage", "ContactPage", "Service", "Article"…
  schemaExtra     Json?                             // validated extra JSON-LD fields
  updatedAt       DateTime @updatedAt
  @@map("seo_meta")
}

model Redirect {
  id         String   @id @default(cuid()) @db.VarChar(30)
  fromPath   String   @unique @db.VarChar(191)
  toPath     String   @db.VarChar(255)
  statusCode Int      @default(301)                 // 301 | 302 | 307 | 308 | 410
  isActive   Boolean  @default(true)
  hits       Int      @default(0)
  lastHitAt  DateTime?
  note       String?  @db.VarChar(160)
  createdAt  DateTime @default(now())
  @@map("redirects")
}

model NotFoundLog {
  path      String   @id @db.VarChar(191)
  hits      Int      @default(1)
  referrer  String?  @db.VarChar(255)
  lastSeenAt DateTime @default(now())
  resolved  Boolean  @default(false)
  @@index([hits])
  @@map("not_found_logs")
}

// ───────────────────────────── Settings ─────────────────────────────

model SiteSetting {
  group       String   @id @db.VarChar(40)         // "general","branding","contact","offices","social","header","footer",
                                                   // "popups","seo","integrations","smtp","forms","security","maintenance"
  data        Json                                 // zod-validated per group; secrets stored encrypted inside
  updatedById String?  @db.VarChar(30)
  updatedAt   DateTime @updatedAt
  @@map("site_settings")
}

model ContentVersion {
  id       Int @id @default(1)
  version  Int @default(1)
  @@map("content_version")
}

// ───────────────────────────── Leads ─────────────────────────────

model Inquiry {                                      // contact, consultation, quick job demand popup
  id         String        @id @default(cuid()) @db.VarChar(30)
  type       InquiryType
  name       String        @db.VarChar(120)
  email      String        @db.VarChar(191)
  phone      String?       @db.VarChar(40)
  company    String?       @db.VarChar(160)
  subject    String?       @db.VarChar(200)
  service    String?       @db.VarChar(80)
  message    String        @db.Text
  sourcePath String?       @db.VarChar(191)
  status     LeadStatus    @default(NEW)
  assignedToId String?     @db.VarChar(30)
  ipHash     String?       @db.Char(64)
  userAgent  String?       @db.VarChar(255)
  createdAt  DateTime      @default(now())
  updatedAt  DateTime      @updatedAt
  @@index([type, status, createdAt])
  @@map("inquiries")
}

enum InquiryType { CONTACT CONSULTATION QUICK_JOB_DEMAND }
enum LeadStatus  { NEW IN_PROGRESS QUOTED WON LOST SPAM CLOSED }

model JobOrder {
  id               String     @id @default(cuid()) @db.VarChar(30)
  referenceNo      String     @unique @db.VarChar(30)    // e.g. JO-2026-000123
  clientReference  String?    @db.VarChar(80)
  companyName      String     @db.VarChar(160)
  orderDate        DateTime   @db.Date
  country          String     @db.VarChar(60)
  city             String?    @db.VarChar(120)
  contactPerson    String     @db.VarChar(120)
  email            String     @db.VarChar(191)
  phone            String     @db.VarChar(40)
  conditions       Json                                   // contract, hours, food, transport, accommodation, insurance,
                                                          // tickets, fee terms, holidays, recruitment mode, visa details, notes
  totalQuantity    Int
  status           LeadStatus @default(NEW)
  assignedToId     String?    @db.VarChar(30)
  pdfFileId        String?    @db.VarChar(30)
  ipHash           String?    @db.Char(64)
  createdAt        DateTime   @default(now())
  updatedAt        DateTime   @updatedAt
  items            JobOrderItem[]
  @@index([status, createdAt])
  @@map("job_orders")
}

model JobOrderItem {
  id                String   @id @default(cuid()) @db.VarChar(30)
  jobOrderId        String   @db.VarChar(30)
  jobOrder          JobOrder @relation(fields: [jobOrderId], references: [id], onDelete: Cascade)
  category          String   @db.VarChar(60)
  profession        String   @db.VarChar(120)
  quantity          Int
  salary            String   @db.VarChar(120)
  ageRequirement    String?  @db.VarChar(60)
  visaProfession    String?  @db.VarChar(120)
  projectReference  String?  @db.VarChar(120)
  tradeTestCentre   String?  @db.VarChar(120)
  experience        String?  @db.VarChar(60)
  visaArrangement   String?  @db.VarChar(60)
  deploymentPeriod  String?  @db.VarChar(60)
  description       String?  @db.Text
  sortOrder         Int
  @@index([jobOrderId])
  @@map("job_order_items")
}

model CandidateApplication {
  id           String     @id @default(cuid()) @db.VarChar(30)
  fullName     String     @db.VarChar(120)
  phone        String     @db.VarChar(40)
  email        String     @db.VarChar(191)
  position     String     @db.VarChar(80)
  country      String?    @db.VarChar(60)
  experience   String?    @db.VarChar(40)
  message      String?    @db.Text
  cvFileId     String     @db.VarChar(30)
  status       CandidateStatus @default(NEW)
  rating       Int?
  assignedToId String?    @db.VarChar(30)
  ipHash       String?    @db.Char(64)
  source       String     @default("cv-form") @db.VarChar(40)   // "cv-form" | "cv-popup"
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  @@index([status, position, createdAt])
  @@index([email])
  @@map("candidate_applications")
}

enum CandidateStatus { NEW SCREENING SHORTLISTED INTERVIEW SELECTED DEPLOYED REJECTED ON_HOLD SPAM }

model LeadActivity {                                 // notes + status history for all lead types
  id        String   @id @default(cuid()) @db.VarChar(30)
  leadType  String   @db.VarChar(30)               // "inquiry" | "job_order" | "candidate"
  leadId    String   @db.VarChar(30)
  userId    String?  @db.VarChar(30)
  action    String   @db.VarChar(40)               // "note", "status_change", "assigned", "email_sent"
  body      String?  @db.Text
  meta      Json?
  createdAt DateTime @default(now())
  @@index([leadType, leadId, createdAt])
  @@map("lead_activities")
}

// ───────────────────────────── Email ─────────────────────────────

model EmailLog {
  id          String      @id @default(cuid()) @db.VarChar(30)
  template    String      @db.VarChar(60)
  toAddress   String      @db.VarChar(191)
  subject     String      @db.VarChar(200)
  status      EmailStatus @default(QUEUED)
  attempts    Int         @default(0)
  lastError   String?     @db.VarChar(500)
  payload     Json                                  // template variables (no secrets, no attachments bytes)
  attachmentFileIds Json?                           // PrivateFile ids
  relatedType String?     @db.VarChar(30)
  relatedId   String?     @db.VarChar(30)
  nextAttemptAt DateTime?
  sentAt      DateTime?
  createdAt   DateTime    @default(now())
  @@index([status, nextAttemptAt])
  @@map("email_logs")
}

enum EmailStatus { QUEUED SENT FAILED GAVE_UP }
```

### 2.y Office spreadsheets (D-157)

`sheet_documents`: title, `docDate` (DATE), `sourceFormat` (CSV/XLSX), `originalName`, `sheets` (JSON grid + marks, values only), `sheetCount`, `rowCount` (so the list never reads the JSON), `version` (optimistic lock), `createdById`, `updatedById`. No relation to `media`; never public.

### 2.x Dashboard-managed public content (D-156)

`gallery_albums` (title, unique slug, sortOrder, isVisible) → `gallery_images` (mediaId, alt, caption, size, showOnHome, sortOrder, isVisible); `videos` (title, youtubeId, optional posterMediaId, duration); `clients` (name, optional logoMediaId, websiteUrl, optional unique slug, shortDescription, longDescription, seoTitle, seoDescription); `company_documents` (groupName, title, issuer, number, year, note, optional pdfMediaId) → `company_document_pages` (mediaId, alt). All carry `sortOrder` and `isVisible`. Media links are real foreign keys: a gallery image or document page cannot outlive its file (`Restrict`), a poster, logo or PDF just becomes empty (`SetNull`); `deleteMedia` names these uses instead of surfacing a database error. Every write calls `publishContent(["managed"])`; the public read is one cached `content.getManaged()`.

Redesign modules (D-168, migration `20261228060000_redesign_modules`, additions only): `hero_slides` (imageMediaId, imageAlt, title, text, buttons JSON); `welcome_popups` (name, desktop and mobile image, imageAlt, linkUrl, startsAt, endsAt); `offerings` (kind `JOB_CATEGORY` or `EMPLOYER_SOLUTION`, slug unique per kind, title, image, shortDescription, longDescription as Tiptap JSON, showOnHome, SEO fields); `countries` (unique name, isoCode, optional flag image, group `ACTIVE` or `MORE`, cities, work). All carry `sortOrder` and `isVisible`. `candidate_applications` gained `preferredCountry`.

Simple content (D-170, migration `20261229060000_simple_content`, additions only): `countries` gained a unique optional slug, image, imageAlt, shortDescription, longDescription and SEO fields. `service_details` (pageId unique, category, subtitle, shortDescription, longDescription, image, imageAlt, showOnHome) sits beside a service's `pages` row; while it exists the page draws it instead of its sections, which stay stored.

Team (D-173, migration `20261230060000_team_members`, additions only): `team_members` (name, designation, optional photoMediaId with `SetNull`, photoAlt, showOnHome, sortOrder, isVisible). The section heading is the `site_settings` row `team` (eyebrow, title, intro).

## 3. Indexing & query rules

- Public page read: `Page` by `slug` (unique) + `publishedRevision` → 1 round-trip with `include`.
- Never `findMany` without `take` in admin lists; server-side pagination (default 25).
- Use `select` to avoid loading `Json` columns in list views.
- `RateLimit`, `Session`, `AuthToken`, `NotFoundLog`, `AuditLog` are pruned by daily cron.
- Raw SQL only through tagged `$queryRaw` (parameterised). `$queryRawUnsafe` is banned (lint rule).

## 4. Seed (`prisma/seed.ts`)

Idempotent (upserts). Seeds: roles + permissions, first Super Admin (from `SEED_ADMIN_EMAIL` / generated password printed once), all pages from `src/content/fixtures`, menus, settings groups with defaults, sample blog posts and categories, `ContentVersion` row.
