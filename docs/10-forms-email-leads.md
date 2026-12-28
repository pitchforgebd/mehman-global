# 10 — Forms, Email (SMTP) & Leads

## 1. Forms inventory

| Form | Where | Stored as | Emails |
|---|---|---|---|
| Contact | Contact page `contact-panel` | `Inquiry(CONTACT)` | admin notification + auto-reply |
| Free consultation | Home, service pages | `Inquiry(CONSULTATION)` | admin + auto-reply |
| Quick job demand (popup + `contact-panel` form variant) | Header "Job Demand Submit" popup, service pages | `Inquiry(QUICK_JOB_DEMAND)` (+ optional attachment) | admin + auto-reply with link to full Job Order form |
| **Job Order (full)** | `/job-order-form` | `JobOrder` + `JobOrderItem[]` + PDF + attachments | admin (PDF attached) + client copy (PDF attached) |
| **Candidate CV** (one form, D-169) | `/candidate-cv-form` and the popup | `CandidateApplication(source=cv-form \| cv-popup)` | admin + candidate confirmation |

Recipient addresses per form, auto-reply on/off and texts are editable in **Settings → Forms**. Dropdown option lists (service types, positions, countries, categories, experience levels…) are also editable there and validated server-side against the current lists.

## 2. Field specs

### Contact / Consultation

Name* (2–120), Email* (email), Phone (E.164-ish, 6–20 digits with +, spaces, dashes), Subject* (≤ 200), Message* (10–5000), Consent* (checkbox).

### Quick Job Demand (popup)

Full name*, Phone/WhatsApp*, Email*, Company (optional), Service type* (select: Local Recruitment, Overseas Recruitment, Construction Manpower Solutions, Hospitality & Facility Management, Others), Message*, optional attachment (PDF ≤ 5 MB), Consent*.

### Job Order (full) — multi-step, same fields as reference

**Step 1 — Employer details**: Company name*, Client job order reference, Date* (default today), Country / deployment sector* (Saudi Arabia, UAE, Qatar, Kuwait, Oman, Bahrain, Other), City / project location, Contact person*, Business email*, Phone/WhatsApp*.

**Step 2 — Manpower requirements** (repeatable rows, 1–30, "Add another trade", remove row, duplicate row):
Trade and grade*, Headcount* (1–5000), Monthly salary. Under "More about this trade", all optional: Category (Construction, Technical/Engineering, Oil & Gas, Facility Management/Cleaning, Hospitality & Catering, Logistics & Warehouse, Security Services, Healthcare, IT & Computer, Other), Age requirement (select), Visa profession, Project reference, Trade test centre, Experience (select), Visa/work-permit arrangement (select), Deployment period (select), Job description.
For the whole order, optional: Test criteria, Staged departures, Needed on site by.
**Total quantity** computed live and re-computed on the server.

**Step 3 — Employment conditions** (all optional selects + "other/see notes"): Contract period, Working hours/weekly off, Overtime basis, Food, Transportation, Accommodation, Insurance/Medical/Iqama, Joining air ticket, Return air ticket, Service charges/fee terms, Holidays/other benefits (text), Mode of recruitment, Visa sponsor details (text), General description (textarea), Additional terms (textarea).
Select options copy the reference wording that is legally careful ("Borne by candidate only where lawful", "As per applicable law and written agreement").

**Step 4 — Documents**: the demand letter (1 file) and other documents (2 files), PDF/DOC/DOCX/JPG/PNG, ≤ 5 MB each.

**Step 5 — Review & submit**: read-only summary with "edit" links per step, declaration text, captcha (if enabled), consent*. Button: **Submit job order**.

Country options are the visible Countries + Other, or the built-in list while that screen is empty.

UX: step rail, validation per step, progress kept in `sessionStorage` (no files) so a refresh doesn't lose data, "Reset form" with confirm. Success screen shows reference number (`JO-2026-000123`) and "PDF sent to your email".

### Candidate CV (page and popup, one form, D-169)

Full name*, Phone or WhatsApp*, Email*, Trade* (visible Job categories + Other; built-in list while that screen is empty), Years of experience (0-60), Preferred country (visible Countries), Message, CV* (PDF/DOC/DOCX/JPG/PNG ≤ 5 MB), consent*. Trade and country are checked on the server against the same lists. `source` records page or popup.

A form whose code cannot run (JavaScript off, or the file did not load) shows the phone number and email instead (`FormFrame`).

## 3. Submission pipeline (Server Action)

```
1. Parse FormData → zod schema (strict, trimmed strings, max lengths)
2. Anti-spam:
   a. honeypot field must be empty
   b. time-trap: signed timestamp issued at render (HMAC with SESSION_SECRET) must be ≥ 3 s old and ≤ 2 h
   c. captcha per settings: none | math (signed challenge) | turnstile (server-side verify)
   d. rate limit (see 07 §6)
3. Files: size + magic bytes + whitelist → write to STORAGE_DIR/private/<yyyy>/<mm>/<random>
4. DB transaction: create lead (+ items) + PrivateFile rows + LeadActivity("created")
5. Side effects (after commit):
   - Job order: generate PDF (pdf-lib) → PrivateFile(job_order_pdf)
   - Queue emails → EmailLog(QUEUED) → try send immediately (timeout 10 s); on failure leave QUEUED with nextAttemptAt
6. Return { ok: true, reference } — never echo internal errors
```

If any step after (4) fails, the lead is still saved (the business never loses a lead because SMTP is down).

## 4. Email

- **Transport**: nodemailer, SMTP config from `SiteSetting("smtp")`: host, port, secure (TLS/SSL/STARTTLS), username, password (encrypted), from name, from email, reply-to, optional DKIM note (DKIM/SPF are configured in cPanel DNS — documented in `13`).
- **Test**: "Send test email" button → result shown with SMTP response/error (sanitised).
- **Retry**: cron every 5 min sends `QUEUED` with `nextAttemptAt <= now`; backoff 5 min → 15 min → 1 h → 6 h → `GAVE_UP` after 5 attempts; failures visible on dashboard.
- **Templates** (`src/server/mail/templates/*.ts`): typed functions returning `{ subject, html, text }`. Simple, table-based HTML that works in Outlook/Gmail, inline styles, logo from branding, brand colour accents, plain-text alternative always included. All variables HTML-escaped.

| Template | To | Content |
|---|---|---|
| `inquiry.admin` | form recipients | all fields, link to admin detail |
| `inquiry.autoreply` | submitter | thanks + what happens next + contact info |
| `jobOrder.admin` | job-order recipients | summary table + PDF attached + admin link |
| `jobOrder.client` | employer | reference number + PDF attached |
| `candidate.admin` | HR recipients | candidate summary + admin link (CV **not** attached by default — setting to attach) |
| `candidate.confirm` | candidate | confirmation, no promises |
| `auth.passwordReset` | user | reset link (30 min) |
| `auth.invite` | invitee | invite link (72 h) |
| `auth.newLogin` (optional) | user | new device login notice |
| `lead.reply` | lead | admin-written reply from the lead detail page |

- Header injection is prevented by nodemailer + zod (no CR/LF in names/subjects).
- Reply-To on admin notifications = submitter email, so staff can reply directly.

## 5. Job Order PDF (pdf-lib)

A4, embedded brand font (subset) + logo; sections: header (company, reference, date), employer details, requirements table (auto page-break), conditions grid, notes, declaration, footer with page numbers and site contact. File name: `JobOrder-JO-2026-000123.pdf`. Generated once; "Regenerate" button in admin.

## 6. Lead management

Covered in `06 §3`. Statuses: inquiries & job orders use `LeadStatus`; candidates use `CandidateStatus`. Every status change/note/email is a `LeadActivity`. CSV export respects filters and permissions and is audit-logged.

## 7. Popups

- Implemented as accessible dialogs (focus trap, Esc to close, return focus), lazy-loaded form code.
- Opened by any link with `kind: "popup"` (header CTAs, cards, sticky bar).
- URL hash support (`#job-order`, `#submit-cv`) so popups are linkable.
- A form never opens on page load. The one exception is the welcome picture on the home page, at the owner's request (D-168): it opens on arrival and on refresh, not on returning to Home from another page, and prints nothing while it is off or outside its dates.
- A country card opens the CV form with that country chosen (`preferredCountry`, checked on the server against the visible countries).
