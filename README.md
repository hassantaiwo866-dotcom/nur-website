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

- No analytics, tracking, waitlist backend, auth, or paid services are configured.
- Closed-alpha status is informational only; no registration data is collected by this site.
- Legal/privacy owner contact, final domain, and final legal copy require owner approval before public launch.
