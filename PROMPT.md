# Run prompts

Put `CLAUDE.md` and the `docs/` folder in the project root (empty folder is fine for Phase 0), open Claude Code there, switch to **plan mode**, and paste the prompt below.

---

## 1. Kickoff prompt (Phase 0)

```
You are acting as a senior full-stack software engineer and senior UI designer on this project.

Read CLAUDE.md, then read every file in docs/ in the order listed in docs/README.md. Do not skip any file — the architecture, CMS, security, SEO, design system and deployment specs all constrain each other.

Context:
- We are building a corporate website + professional admin dashboard + section-based CMS for a Bangladesh recruitment/manpower agency. Page structure, menu and sections mirror amcoenterprise.com (structure only, never its content or branding) — see docs/03-sitemap-and-pages.md.
- Stack: Next.js 16 + TypeScript (strict), Tailwind v4, MySQL + Prisma 7 (MariaDB driver adapter), Motion (motion/react), Phosphor icons. Hosting is cPanel shared hosting via "Setup Node.js App" (Passenger), so the runtime must stay lite: no native runtime dependencies, small client JS, cached public reads.
- Work strictly phase by phase as defined in docs/14-phases.md. Frontend first (Phases 1–3 on fixture data via the content contract), backend after.
- For ALL UI and visual design work, use the installed `unslop` skill together with docs/09-design-system.md. The result must look professional and human-designed, never like an AI template.

Task now: Phase 0 only — Foundation & walking skeleton.
1. In plan mode, produce a detailed plan for Phase 0: exact packages (latest stable, to be pinned), config files, folder structure, scripts, CI workflow, the deploy script, and the host verification checklist from docs/13-deployment-cpanel.md §1. List risks and any questions you need answered (for example: package manager, Node version on my host, whether I have SSH).
2. Wait for my approval before writing code.
3. After approval, implement Phase 0, run typecheck/lint/test/build, and verify every acceptance criterion in docs/14-phases.md for Phase 0.
4. Verify Next.js 16 and Prisma 7 specifics (proxy.ts, cacheComponents, revalidateTag/updateTag signatures, prisma.config.ts, adapter import paths) against the official docs and record actual versions and findings in docs/DECISIONS.md.
5. Update docs/PROGRESS.md, give me a short summary of what was done, what I must do on the cPanel host, and the exact commands to run — then STOP. Do not start Phase 1.
```

---

## 2. Prompt for every next phase

```
Continue with Phase <N> — <phase name> from docs/14-phases.md.

First re-read CLAUDE.md, docs/PROGRESS.md, docs/DECISIONS.md and the docs that this phase depends on. Use the `unslop` skill for any UI work.

In plan mode: list the files you will create/change, the order of work, how each acceptance criterion will be verified, and any open questions. Wait for my approval.

After approval: implement, run typecheck/lint/test/build (+ e2e where the phase requires), fix everything until green, check the UI at 360/768/1280 px and with keyboard only, update PROGRESS.md and DECISIONS.md, summarise, and STOP before the next phase.
```

---

## 3. Fix / review prompt (when something is off)

```
Review the work of Phase <N> against docs/14-phases.md acceptance criteria, CLAUDE.md non-negotiables, docs/07-security-auth-rbac.md and docs/09-design-system.md (use the `unslop` skill for the design review).
List every gap or bug with file paths, severity and a proposed fix. Do not change code until I approve the list.
```
