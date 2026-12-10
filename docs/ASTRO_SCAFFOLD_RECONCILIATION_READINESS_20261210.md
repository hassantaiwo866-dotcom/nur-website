# Nūr Website — Astro Scaffold Reconciliation Readiness

**Date:** 10 December 2026  
**Repository:** `hassantaiwo866-dotcom/nur-website`  
**Reviewed branch:** `feature/website-design-system`  
**Audit branch:** `docs/video-research-website-20261210`  
**Scope:** GitHub source/documentation inspection. No local workstation files were accessible in this audit; no local changes were touched.

## 1. Executive result

The GitHub website repository does **not currently contain a complete Astro project scaffold** on either `main` or `feature/website-design-system`.

Observed root contents:
- `README.md`
- `docs/`
- `src/` (on `feature/website-design-system` only)

Not observed at the root:
- `package.json`
- package lockfile
- `astro.config.*`
- `tsconfig.json`
- test/build configuration
- CI workflow

The website's own documentation explicitly says the Astro scaffold remains on the user's PC and has not yet been reconciled into GitHub. It also warns that build, browser, accessibility and device verification have not been run. This is consistent with the live repository listing.

**Blocker:** The local project at `C:\Users\Taiwo\Documents\projects\nur-website` must be inspected on the user's workstation before files can safely be reconciled. This remote session cannot inspect that local working tree, so it cannot determine whether there are uncommitted changes or which manifest/lockfile/configuration is authoritative. Do not recreate the scaffold from guesses.

## 2. Documentation and source inspected

- `docs/IMPLEMENTATION_PROGRESS.md`
- `docs/INFORMATION_ARCHITECTURE.md`
- `docs/PRIVACY_TRUST_SECTION_SPEC.md`
- `src/pages/index.astro`
- `src/pages/how-it-works.astro`
- GitHub root listing for `main`
- GitHub root listing for `feature/website-design-system`

The docs report that homepage sections, shared layout source and `/how-it-works/` source have been committed, but build/browser/device verification remains pending. They deliberately leave analytics, cookies, trackers, third-party scripts, alpha registration, legal pages, support contact and deployment unimplemented.

## 3. Safe reconciliation procedure

Run these commands in PowerShell on the machine that contains the existing project. They are read-only and do not discard or modify files:

```powershell
Set-Location "$HOME\Documents\projects\nur-website"

git status --short --branch
git branch --show-current
git remote -v
git log -5 --oneline --decorate

Get-ChildItem -Force | Select-Object Name,Mode,Length
Get-ChildItem -Force -File |
  Where-Object { $_.Name -match '^(package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|astro\.config\..*|tsconfig\.json)$' } |
  Select-Object Name,Length

git diff --stat
git diff --cached --stat
```

Do not run `git reset`, `git clean`, `git checkout .`, `git stash`, or overwrite the local project. Do not copy files until the status and file inventory are reviewed.

After the output is reviewed:
1. Identify the local branch and all uncommitted/untracked files.
2. Confirm whether the local project is the Astro 7.4.13 project previously used for development.
3. Compare local `package.json`, lockfile, Astro config, `src/`, `public/`, scripts and tests against the GitHub branch.
4. Preserve unique local work and resolve conflicts file-by-file.
5. Commit the scaffold reconciliation on a dedicated working branch.
6. Run `npm ci` only when the committed lockfile and manifest are confirmed consistent.
7. Run the actual documented build script and inspect the built output.
8. Browser-check `/` and `/how-it-works/`, then run accessibility and mobile checks.
9. Update `docs/IMPLEMENTATION_PROGRESS.md` with exact commit, commands and results.

## 4. Website trust/privacy audit sequencing

Do not begin writing generic privacy, cookie or refund pages before the project is buildable and the actual release data flows are inventoried.

The current specifications already call for:
- No analytics, cookies, trackers or third-party scripts by default.
- No closed-alpha registration/waitlist collection until the real backend and privacy/security gates exist.
- Privacy and terms pages based on actual processing and operator details.
- Accessibility including keyboard access, visible focus, contrast and reduced motion.
- No fabricated testimonials, unsupported metrics or unverified product claims.

The current source/documentation says legal pages, support contact and data-request service are not implemented. Treat those as launch-readiness gaps, not as permission to invent operator details or legal statements.

## 5. Current verification record

| Check | Result |
|---|---|
| GitHub root on main inspected | Complete; README only |
| GitHub root on feature branch inspected | Complete; README, docs, src |
| Website docs reviewed | Complete |
| Astro manifest present in inspected GitHub root | Not found |
| Lockfile present in inspected GitHub root | Not found |
| Astro config present in inspected GitHub root | Not found |
| Local working tree inspected | Blocked; requires user workstation |
| Local changes preserved | No local operation performed |
| Astro build | Not run |
| Browser routes | Not run |
| Accessibility/device audit | Not run |
| Website code changes | None |

## 6. Next required input

Provide the PowerShell output from the read-only commands in section 3. Once the local status and file inventory are visible, the reconciliation can proceed without risking existing work.
