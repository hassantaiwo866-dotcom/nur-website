# Nūr website

Public Astro website for Nūr.

## Requirements

- Node.js `>=22.23.4` (see `package.json` `engines`)
- npm (use `npm.cmd` on Windows PowerShell if script execution policy blocks `npm`)

## Local development

```bash
npm ci
npm run dev
```

## Production build

```bash
npm ci
npm run build
npm run preview
```

Build output: `dist/` (static site).

## Production URL / metadata

Set `SITE_URL` in the deployment environment before production build so canonical and social metadata use the approved domain:

```bash
SITE_URL=https://example.com npm run build
```

Do not hardcode a final domain until it is approved.

## Deployment (static hosting)

- Build command: `npm run build`
- Output directory: `dist`
- Node version: `22.23.4+`
- Environment variable: `SITE_URL=https://<approved-domain>`

Deploy `dist/` to a static host (Cloudflare Pages / Netlify / equivalent). Configure the host to serve `404.html` for unknown routes. No server runtime is required.

## Notes

- No analytics, tracking, auth, or paid services are configured.
- A local early-access waitlist backend reference implementation exists in `services/waitlist-api` with a `/waitlist/` page; it is **implemented locally / tested locally / not deployed / not publicly operational**, and public registration remains inactive because `PUBLIC_WAITLIST_ENDPOINT` is unset. Real email delivery and hosting/persistent storage are unverified; privacy/legal approval is outstanding. See `docs/WAITLIST_ARCHITECTURE.md` and `docs/DEPLOYMENT_READINESS.md`.
- Closed-alpha status is informational only. The public website has no active registration endpoint; the local waitlist implementation can process test submissions, but public registration remains disabled.
- Legal/privacy owner contact, final domain, and final legal copy require owner approval before public launch.
