# Admin Guide

A plain-language guide to running the Mehman Global Services website day to
day. It assumes no technical background. For anything about hosting,
deployment or the technical setup, see `OPERATIONS.md` instead — that one is
for whoever maintains the server, not for daily content work.

Screenshots are not included yet — add your own once the real content and
branding are in place. Every screen name below matches exactly what you will
see in the left-hand menu.

## 1. Signing in

Go to `/admin/login` on your site (e.g. `https://yoursite.com/admin/login`)
and sign in with your email and password.

- **First time signing in**: the password you were given must be changed
  immediately — the system will not let you do anything else until you set
  a new one. This is deliberate: a password that has ever been written down
  or sent by email is treated as already exposed.
- **Two-factor codes (2FA)**: if your role requires it, you will also be
  asked for a 6-digit code from an authenticator app (Google Authenticator,
  Authy, etc.) after your password. Set this up once under **your name (top
  right) → Profile → Two-factor authentication**.
- **Forgot your password**: use "Forgot password?" on the sign-in page. The
  link that arrives by email expires after a short time and only works once.
- **Locked out**: too many wrong attempts locks the account for a short
  cooldown period, shown on screen. This is normal and protects the account
  — wait it out or ask a Super Admin to unlock you.

## 2. Dashboard

The first screen after signing in. It shows a handful of numbers worth
knowing at a glance — new leads waiting, drafts not yet published, and
similar counts. It is a summary, not a to-do list with deadlines; use the
sections below for the actual work.

## 3. Pages

**Pages → [pick a page]** opens the page editor, which has three tabs:

- **Content** — the actual sections on the page (text blocks, image
  galleries, forms, etc.). Changes here are **saved as a draft
  automatically** as you work — nothing goes live until you press
  **Publish**.
- **SEO** — the page's title and description as they appear in Google
  search results and when the page is shared on social media. There is a
  live preview of both, plus a checklist (green/amber/red) telling you if
  the title or description is a good length, and whether you've used your
  chosen keyword. None of this is required reading to publish a page — it's
  there for whoever wants to polish search visibility.
- **Settings** — the page's title in the menu, its address (the part of the
  URL after your domain), and a few page-specific options depending on the
  page type.

**Changing a page's address.** If you change a published page's address
(what comes after the domain in the URL), the system automatically creates
a redirect from the old address to the new one — so a link or bookmark to
the old address still works, it just lands on the new page. You'll see a
note on screen telling you exactly which redirect will be created before
you save. The home page's address can never be changed.

**Draft vs. published.** A page can sit as an unpublished draft indefinitely
— visitors never see it until you press Publish. After publishing, every
further change to the Content tab is still a draft until you publish again;
the SEO and Settings tabs save immediately, since there's nothing in them a
visitor would see mid-edit.

**Previewing.** Use the Preview button to see a draft exactly as a visitor
would, before publishing.

**Duplicating and deleting.** From the Pages list, open a page's row menu to
duplicate it (useful as a starting point for a similar new page) or delete
it. The home page and a handful of other core pages cannot be deleted, only
edited — the system will tell you if you try.

## 4. Services

**Services** (under *What we offer*) is one list and one form. Press **Add
service** or **Edit**, fill in the title, category, subtitle, feature image,
short description and long description, tick where it shows, and save. The
website changes within about five seconds; there is no separate publish step.
Drag to change the order. Home shows the first six ticked for it.

**Services, Job categories, Investors & employers, Countries and Clients all
use this same form.** The address and the Google title and description are
under **More options**, and can be left alone.

Each of the first seven services once had a longer page built from sections.
That page is kept: **More options → Use the older page again** brings it back.

## 5. Posts (the blog)

**Posts** works like Pages but simpler: one editor, one form, saving a
published post updates the live site immediately — there is no separate
draft/publish step the way pages have. Set a status (Draft, Scheduled,
Published) and, for a scheduled post, a publish date; the post becomes
visible on its own once that date arrives, with no further action needed.

Posts belong to **categories** and can carry **tags** — manage the list of
each from **Posts → Categories** / **Posts → Tags**.

## 6. Menus

**Menus** controls the header navigation, the footer's link columns, and
the legal links (privacy policy, terms, etc.) at the very bottom of every
page. Add, reorder (drag), or remove links; each one can point at a page, a
post, a file, or an external address.

## 7. Media

**Media** is the shared library of every image and document used anywhere
on the site. Uploading here is how an image becomes available to pick in a
page's Content tab, a post's cover image, or anywhere else that needs one.
A file already in use elsewhere cannot be deleted until nothing references
it — the system will say where it's used if you try.

### Gallery, Videos, Clients and Company documents

These four sidebar screens (under Library) hold the pictures, videos, client logos and licence/certificate scans that appear on the public site. Add or change something there and the website updates by itself, as long as the page's section is set to read from it.

- **Choosing albums for a page:** in the page editor, an Image gallery set to *The Gallery screen* shows **Which albums** with a tick box per album. Tick the ones this section should show; leave them all unticked to show every album, each under its own title.
- **Gallery:** make an album, open it, drop several photographs at once. Give each real alt text (it is read aloud to blind visitors). Drag to reorder; Hide keeps a photograph without showing it.
- **Videos:** paste any YouTube link. A poster image is optional; without one YouTube's own thumbnail is shown. The video loads only when a visitor clicks it.
- **Clients:** drop several logos at once, then rename each (the name is the logo's alt text) and add a website if they have one.
- **Company documents:** pick the heading it is filed under, add the page scans and an optional PDF. **Scans are public as soon as you save, so cover names, passport numbers and salaries first.**
- **Home page "Employers we deploy to":** this logo wall reads Clients on its own. Add logos under Clients and they replace the placeholder names; until the first one is added the placeholders still show.
- **Client pages:** each client has its own page at `/clients/<address>`. Its logo card opens that page; the website, when filled in, is a link there.
- **Gallery on the home page:** in an album, tick **Show on the home page** for the photographs you want there and choose a size.

### Home page and What we offer

- **Hero slides:** the pictures at the top of Home. The first one you add replaces all the built-in slides, so add every slide you want.
- **Welcome popup:** one picture for computers (1600 x 960) and one for phones (960 x 1200). It shows while it is on and between its dates. A start or end time can take up to five minutes to apply.
- **Job categories** and **Investors & employers:** each entry gets its own page as soon as it is saved. Home shows the first four ticked **Show on the home page**; if none is ticked, that part of Home is hidden.
- **Countries:** once you add one, the list replaces the built-in countries, so add all of them. Home shows all of them, moving in two rows, with those ticked **Show on the home page first** at the front; they are also on the `/countries` page, and each has its own page. A country with nothing written yet says its details are being prepared, so fill in the short and long description when you have them.
- **Long description:** the toolbar has heading size, bold, underline, italic, text colour, lists, alignment, link, picture, video, table, quote, line, undo and redo. Besides text it takes pictures (uploaded there; click one to describe it), YouTube or Vimeo links, and tables. Pictures copied from another website are not pasted; upload them instead.
- The names in **Job categories** and **Countries** are also the choices in the CV form, and Countries those in the job demand form.
- A change reaches the website within about five seconds.
- **Team** (under Company): first the **Section heading** (small label, title, one line of text); it is used on Home and on the `/team` page, so one change renames both. Then add each person with a photo, name and designation. Use an upright photo with the face in the upper half; without one the card shows the person's initials. Home slides through those ticked **Show on the home page** (the first eight if none is ticked), and the **View all team** button opens `/team` with everyone shown on the website. Drag to change the order. While nobody is added the section stays off the website. To show the team on another page, add the **Team** section in the page editor.
- **Licences & certificates:** four cards to a row, in the order you drag them into. **Clients:** the logos move in two rows; pointing at them stops both.
- **Showing them on a page:** in the page editor, open the section and set **Where the items come from** to the matching screen. A new Image gallery, Videos or Documents section starts on its screen already; an older one that holds typed-in items keeps them until you switch it. The home page's logo wall and video section currently hold placeholder items typed into them; switch them over once real logos and videos are added.
- **"Not on the website yet":** each of the four screens says at the top which published pages show its list. If it says *Not on the website yet*, nothing will appear until a page has the matching section set to that screen. Example, the Gallery page: Pages → Gallery → Content → Add section → Image gallery → Where the items come from: *The Gallery screen* → Publish (delete the old typed-in photo sections if they are no longer wanted).
- A file used by any of these cannot be deleted from Media until it is removed here first.

### Documents (office spreadsheets)

For staff who keep sheets such as a staff list or a payroll month. These are private: they appear only here, never on the website. Give someone the **Documents Manager** role (Users & Roles) and they see this screen and nothing else.

1. **Add document:** type a title, choose the document's date (the month the sheet is about, not necessarily today), choose a CSV or XLSX file up to 2 MB. It opens at once as a table.
2. **Edit:** click a cell and type, or press Enter or F2 to change what is there. Enter moves down. Escape cancels. Delete clears the selected cells. Undo reverses the last change.
3. **Mark:** select cells (drag, or hold Shift and click) and press a colour. **Clear mark** removes it. Everyone who opens the file sees the same marks.
4. **Save changes** (or Ctrl+S). If someone else saved first you are told who, and your edits stay on screen; download them, then reload.
5. **Download XLSX / CSV** gives the file back, with marked cells coloured in the XLSX. Formulas are kept as the value they last calculated, and the sheet will not recalculate.
6. **Delete file** removes it for everyone and cannot be undone. Who can delete is a separate permission.

Only values are kept: fonts, column widths, merged cells and charts are not. A file over 5,000 rows or 60 columns must be split.

## 8. Leads

Every form submission on the public site (a job order, an inquiry, a
candidate's CV) lands in one of three lists:

- **Leads → Inquiries** — general contact-form messages.
- **Leads → Job Orders** — employer requests for workers, including any
  attached documents and, once reviewed, a generated PDF summary.
- **Leads → Candidates** — CVs submitted by job seekers. Filter by trade and by
  the country they want to work in. A CV opens only for signed-in staff.

Opening any lead lets you: change its status (e.g. New → In progress →
Closed), assign it to a staff member, add an internal note (visible only to
staff, never to the sender), and reply by email directly from the record —
the reply is logged against that lead. Each list screen also has a **CSV
export** button for pulling the list into a spreadsheet, and a spam flag for
anything that clearly isn't a real lead.

## 9. SEO

A set of tools for how the site is found on search engines:

- **SEO → Overview** — a single health score for the site's search
  visibility, plus a list of specific issues (a page with no description, a
  title duplicated on two pages, a page nothing links to) each with a
  direct "Fix" link to the exact screen that fixes it.
- **SEO → Defaults** — the fallback title and description used when a page
  or post has not set its own, plus a few fields that feed the structured
  data search engines read about your organisation (founding date, official
  profile links, etc.).
- **SEO → Redirects** — manage address changes by hand (most are created
  automatically when you rename a page or post, as described in section 3,
  but this is where you can add, edit or remove any redirect directly).
- **SEO → 404 Monitor** — a list of addresses visitors or search engines
  tried to reach that don't exist. Useful for spotting broken links from
  elsewhere; each row has a one-click "create a redirect from this" action.
- **SEO → Robots & Sitemap** — controls which pages search engines are
  allowed to crawl, and includes the one setting that matters most **before
  launch**: "discourage search engines." See section 12.

## 10. Settings

Site-wide configuration, one screen per topic: **General** (site name,
licence number, tagline), **Branding** (logo, colours), **Header & footer**,
**Popups** (the two site-wide popup forms), **Maintenance mode** (puts up a
holding page for everyone except signed-in staff), **Contact & offices**,
**Social links**, **Forms & anti-spam**, **Email settings** (the address
leads and notifications are sent from), **Integrations** (analytics,
verification codes), and **Security** (password/lockout rules, 2FA
requirements by role).

**Company profile button:** Settings → Header & footer → Footer tab →
**Company profile (PDF)** → upload or choose the PDF → Save settings. A
"Company profile" button then appears in the footer of every page; it opens
the PDF in a new tab, where visitors read it in the browser's own viewer
(and can download it from there). To change it, choose another PDF; to take
the button away, clear the field and save.

Each change on these screens takes effect on the live site immediately —
there's no draft/publish step, so double-check before saving.

## 11. Users & Roles

**Users** lists every staff account. From here you can invite a new person
(they get an email with a one-time link to set their own password),
suspend an account, force someone to sign out of every device at once, or
reset someone's two-factor setup if they've lost their device.

**Roles** defines what each kind of account is allowed to see and do (for
example, a "SEO Manager" role might only see the SEO section and not be
able to edit pages). The system always keeps at least one Super Admin —
you cannot remove the last one, even by accident.

## 12. Before you go live

Two things specifically, beyond the general launch steps your technical
contact will walk through:

1. **Turn off "discourage search engines."** Go to **SEO → Robots &
   Sitemap** and switch it off. Until you do, the entire site tells every
   search engine not to index it — correct while you're still setting
   things up, wrong on launch day.
2. **Replace placeholder content.** Run a search of your own judgement over
   the site for anything that still reads as a placeholder (demo partner
   logos, unattributed quotes, "figures to confirm," the sample legal
   pages) — your technical contact can also run a script that lists every
   such marker still in the system (`pnpm check:content`) if that's easier.

## Getting unstuck

- **A screen you expect to see isn't in the menu**: your role doesn't
  include it. Ask a Super Admin to adjust your role under **Roles**, or to
  do that one task for you.
- **"This section is not part of your role"**: the same thing, enforced the
  moment you try to open a screen directly, not just hidden from the menu.
- **Something looks broken, not just unfamiliar**: check `OPERATIONS.md`'s
  troubleshooting table, or contact whoever maintains the site.
