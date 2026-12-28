# 03 — Sitemap, Menu & Page Sections

Source: analysis of https://amcoenterprise.com (Nov 2026). We keep the **same pages, menu and section inventory**; copy, images and design are new.
Section type names refer to the registry in `04-cms-and-sections.md`.

## 1. Routes

URLs are flat (like the reference) — menu hierarchy is independent from URL hierarchy. No trailing slash.

| Route | Template | Notes |
|---|---|---|
| `/` | `home` |  |
| `/about-us` | `standard` |  |
| `/gallery` | `standard` | parent (for breadcrumbs): About Us |
| `/legal-documents` | `standard` | parent: About Us |
| `/success-records` | `standard` | parent: About Us |
| `/letter-of-appreciation` | `standard` | parent: About Us |
| `/executive-search` | `service` |  |
| `/bulk-requirement` | `service` |  |
| `/local-recruitment` | `service` |  |
| `/overseas-recruitment` | `service` |  |
| `/assessment-and-testing-services` | `service` |  |
| `/construction-manpower-solutions` | `service` |  |
| `/hospitality-facility-management` | `service` | single canonical URL (reference had a duplicate `-2`) |
| `/blog` | `blog-index` | paginated `?page=2` |
| `/blog/[slug]` | `blog-post` |  |
| `/blog/category/[slug]` | `blog-index` | filtered |
| `/contact-us` | `standard` |  |
| `/job-order-form` | `form` | full employer demand form |
| `/candidate-cv-form` | `form` | full candidate form |
| `/privacy-policy` | `standard` | **new** — required for form consent and SEO trust |
| `/terms-and-conditions` | `standard` | **new** |
| `404` | — | custom, with search-free helpful links |

All rows except blog routes are **Page** records in the DB (any new page can be created in the CMS with any slug). Templates only control layout chrome (e.g. `service` adds the related-services rail and breadcrumb style); the body is always sections.

## 2. Menus (editable in Menu Manager)

### Header (primary)

```
Home                                   → /
About Us                               → /about-us
  ├─ Gallery                           → /gallery
  ├─ Legal Documents                   → /legal-documents
  ├─ Success Records                   → /success-records
  └─ Letter Of Appreciation            → /letter-of-appreciation
Services                               → (no link; opens dropdown)   ← configurable: "none" link type
  ├─ Executive Search
  ├─ Bulk Requirement
  ├─ Local Recruitment
  ├─ Overseas Recruitment
  ├─ Assessment And Testing Services
  ├─ Construction Manpower Solutions
  └─ Hospitality & Facility Management
Blog                                   → /blog
Contact Us                             → /contact-us
```

Header CTAs (settings, not menu): **Job Demand Submit** → `/job-order-form`, **Candidate CV Submit** → `/candidate-cv-form`.
Desktop: dropdowns open on hover + keyboard focus; Services dropdown may render as a 2-column mega panel with icon + one-line description per service. Mobile: full-height drawer with accordion sub-menus and both CTAs pinned at the bottom.

### Footer menus

- **Services** (4 links in reference — editable): Local Recruitment, Overseas Recruitment, Construction Manpower Solutions, Hospitality & Facility Management.
- **Quick Links**: Home, About Us, Blog, Contact Us (+ Privacy Policy, Terms — new).
- **List pages** (D-171): `/for-employers` under For employers, `/job-categories` under For job seekers, `/countries` under Company.

### Global UI (all public pages)

- Header: logo, primary menu, 2 CTAs.
- Footer: logo, short about line, licence line (e.g. "Govt. Licence RL-xxxx"), social links (LinkedIn, Instagram, X, YouTube, Facebook optional), **Company Profile** download (PDF) + QR code, Services menu, Quick Links menu, HQ address, phones, email, copyright.
- **Popups** (dialogs): Quick Job Order (short form) and Quick CV Submit (short form). Opened by any CTA whose link type is `popup:job-order` / `popup:cv`.
- **Sticky bottom bar** (mobile, configurable): "Clients Requirement Submit" + "Candidate CV Submit".
- Optional (off by default): floating WhatsApp button.

## 3. Page-by-page section inventory

Format: `n. section-type (variant) — purpose [items]`

### 3.1 Home `/`

> The current order and contents are in D-167 and D-170. The list below is the original brief.

1. `hero-slider` — 3 slides, each: eyebrow, headline, text, primary CTA, background image [3]
2. `stats` — Years, Offices Globally, Happy Clients, Candidates Deployed [4]
3. `rich-split` — company introduction (licence, association membership, sectors, countries) + image + badges
4. `rich-split` (reversed) — professional recruitment & deployment text
5. `card-grid` (image) — "Opportunities for Job Seekers": Job Openings, Logistics & Warehousing, Civil & Construction, GCC Work Permits; CTA per card opens CV popup [4]
6. `card-grid` (image) — "For Employers | Clients | Investors": Welding & Fabrication, Skilled General Labour, Corporate Partnership, Oil & Gas Professionals; CTA per card (external skills link or job-order popup) [4]
7. `card-grid` (icon) — "Our Professional Services": Overseas Recruitment, Local Recruitment, Visa Processing, Technical Skill Assessment, Executive & Headhunting, Workforce Management; each links to its service page [6]
8. `route-network` — Global Recruitment Network: UAE (Dubai), Kuwait, Malaysia, Russia, Qatar, Saudi Arabia [6]
9. `cta-band` — "Let's work together" consultation CTA (popup)
10. `feature-list` (with image) — "Why choose us" [7 points]
11. `card-grid` (image, tag) — Global Potential: Global Reach, Asian Market Expertise, Middle East Presence [3]
12. `card-grid` (icon, compact) — Industries We Serve: Healthcare, Education, Construction & Infrastructure, Oil & Gas, Retail & FMCG, IT, Automotive, Civil & Mechanical Engineering [8]
13. `video-gallery` — "Explore via videos" [1–6 YouTube]
14. `logo-wall` (marquee or grid) — Trusted Partners [~90 logos; de-duplicated]
15. `logo-wall` (single, linked) — Parent Organization [1]
16. `logo-wall` (grid, linked) — Sister Concerns [8]
17. `testimonials` — Client feedback (name, role, company, quote, optional language tag) [3+]
18. `cta-band` (statement) — mission-style statement + CTA
19. `map-embed` — HQ map
20. `contact-panel` (form: consultation) — "Get Free Consultation": Name, Email, Phone, Subject, Message

### 3.2 About Us `/about-us`

1. `page-hero` — title "About Us", breadcrumb
2. `logo-wall` (grid, linked) — sister concerns [8]
3. `rich-split` — About intro (licence, membership, countries)
4. `rich-text` — 2–3 themed blocks ("Strategic recruitment", "Quality, training & client satisfaction")
5. `process-steps` — Requirement Analysis → Sourcing & Talent Acquisition → Screening & Shortlisting → Interview & Skill Testing → Documentation & Medical → Visa Processing & Deployment [6]
6. `stats` [4]
7. `mission-vision` — Mission + Vision
8. `leader-message` — CEO/MD photo, name, title, message, signature line
9. `map-embed`
10. `cta-band` — "We're here to help" → contact

### 3.3 Gallery `/gallery`

1. `page-hero` — eyebrow "Visual Journey", title, intro
2. `anchor-nav` — jump links to the gallery groups below
3. `card-grid` (image, link-tile) — 3 featured highlight cards linking to anchors [3]
4. `image-gallery` — "Hosting our valued clients & international delegates" [~9]
5. `image-gallery` — "Our staff planning" [~6]
6. `card-grid` (image, tag) — batch departures by country (Saudi Arabia, UAE, Malaysia, Kuwait, Qatar, Oman) [6]
7. `image-gallery` — "Client-led talent assessment sessions" [~26]
8. `cta-band` — 2 CTAs: Candidate CV Submission, Clients Requirement Submit
   Every image: alt required, caption optional but unique; lightbox with keyboard + swipe.

### 3.4 Legal Documents `/legal-documents`

1. `page-hero` — eyebrow "Verified operational transparency", title
2. `rich-split` — "Official certifications" text
3. `rich-text` — "Our commitment to transparency"
4. `document-gallery` — groups: Company Licence Registration [3], Association membership (e.g. BAIRA), ATAB, Travel Agency Registration, Chamber of Commerce, ISO 9001:2015 [1 each] — each doc: title, issuer, number (optional), image(s), optional PDF
5. `cta-band` — "Need additional verification?" → Contact Compliance Team

### 3.5 Success Records `/success-records`

1. `page-hero` — eyebrow "Official recruitment archives", title
2. `rich-text` — "Sample demand letters" + "Proof of operational capability"
3. `document-gallery` (grid) — demand letters [12] (allow blur/redaction note; editors must redact personal data before upload)
4. `process-steps` — Demand Received → Sourcing & Screening → Processing & Visas → Deployment [4]
5. `cta-band` — "Need official record verification?" → popup job-order / contact

### 3.6 Letter of Appreciation `/letter-of-appreciation`

1. `page-hero` — eyebrow, title, intro, CTA "View documents" (anchor)
2. `stats` (compact) — Document pages, Latest dated certificate (year), Partner recognitions, Countries covered [4]
3. `document-gallery` (stacked, full width) — letters with issuer captions [6]
4. `cta-band`

### 3.7 Service pages (shared `service` template, 7 pages)

All service pages use the same section types in different combinations. Reference combinations:

**Overseas Recruitment** — `page-hero` (+image) · `rich-split` overview with 4 bullets · `card-grid` "Why choose" [3] · `process-steps` [4: Global Sourcing, Documentation, Pre-departure Training, Deployment] · `card-grid` (image, tag) Global reach [3] · `faq` [3] · `contact-panel` (info only: "Still have questions?")

**Local Recruitment** — `page-hero` (+2 CTAs) · `stats` [4] · `rich-split` overview with badges (Govt. licensed, licence no.) + 4 bullets + CTA · `card-grid` "Why choose" [3] · `card-grid` industries [4] · `process-steps` [4] · `contact-panel` (form: job-demand quick) · `cta-band` "Need this service?"

**Construction Manpower Solutions** — `page-hero` (+2 CTAs, 5 stats inline) · `feature-list` sectors [4] · `card-grid` "Why us" [3] · `process-steps` [4: Skill Assessment, Safety Induction, Mobilization, Performance Monitoring] · `feature-list` Safety & compliance [5] · `cta-band` "Need this service?" (quote + call) · `related-services` [3] · `contact-panel` (form) · `faq` [3]

**Hospitality & Facility Management** — `page-hero` (+2 CTAs, 3 badges) · `rich-split` overview (must have body text) · `card-grid` key features [4] · `cta-band` · `related-services` · `card-grid` (numbered) Why choose [3] · `process-steps` [4] · `rich-split` service standards (+image, 3 items) · `faq` [3] · `contact-panel` (info)

**Bulk Requirement** — `page-hero` (+CTA popup, image) · `stats` [4] · `feature-list` "Infrastructure standard" [4] · `rich-text` logistics · `rich-split` "Bulk recruitment edge" · `pull-quote` · `card-grid` (icon) spectrum of services [8] · `cta-band` (2 phone CTAs)

**Executive Search** — `page-hero` (+CTA, 1 stat) · `rich-split` research-led headhunting · `route-network` (list variant) talent hubs [6 cities] · `card-grid` (image) [3: Leadership & C-suite, Engineering Management, Project Operations] · `process-steps` [4: Market Research, Psychometric Evaluation, Confidential Shortlist, Strategic Negotiation] · `stats` [3]

**Assessment & Testing Services** — `page-hero` (+image) · `rich-text` intro · `card-grid` (icon) "The Edge" [4] · `card-grid` (image) assessment sectors [6: Welding & Fabrication, Mechanical, Civil Construction, Electrical, Cleaning Services, Other] · `process-steps` [5: Speak to us, We source, Analyse, Introductions, Support]

Template chrome for `service`: breadcrumb, and (if not already placed as a section) an auto "Other services" block before the footer.

### 3.8 Blog

- `/blog`: page hero (title "Insights & News") · featured post (latest) · grid of post cards (cover image, category, title, excerpt, date, reading time) · pagination · category filter chips.
- `/blog/[slug]`: breadcrumb · title, date, author, reading time, category · cover image · table of contents (auto from H2/H3) · body (rich text JSON) · share links · author box (optional) · related posts [3] · CTA band (job order / CV).

### 3.9 Contact Us `/contact-us`

1. `page-hero` — "Contact Us", subtitle
2. `contact-panel` (form: contact) — "Get in touch": Name, Email, Phone, Subject, Message
3. `offices` — HQ Dhaka + Riyadh, Dammam, Jeddah, Dubai, Doha (each: city, country, address, phones, email, map link) [6]
4. `map-embed`

### 3.10 Form pages

- `/job-order-form` — `page-hero` (compact) · `form-embed` (job-order) — full multi-step employer form (see `10`).
- `/candidate-cv-form` — `page-hero` (compact) · `form-embed` (candidate-cv) — full candidate form (see `10`).

## 4. Seed content rule

Fixtures use the **real client identity** — Mehman Global Services, Government of Bangladesh licence **RL-2337** — because the frontend is shown to the client (D-025). Copy is still original and written for this project, never taken from the reference site. Images: neutral labelled placeholders (solid tone + a caption naming the photo needed, e.g. "Photo: trade test, welding bay") until the client supplies real photographs; no generated or stock photography. Every invented fact — statistics, office addresses, testimonials, partner names — is a placeholder the client must confirm before launch, and the QA checklist verifies none survive.

## Listing pages (D-168)

`/job-categories`, `/job-categories/[slug]`, `/for-employers`, `/for-employers/[slug]`, `/countries`, `/countries/[slug]` and `/clients/[slug]` are written by the dashboard lists, not by the page editor. All are in the sitemap with breadcrumbs, metadata and JSON-LD. A hidden or unknown address is a 404.
