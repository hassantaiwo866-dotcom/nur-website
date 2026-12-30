// @ts-check
import { defineConfig } from 'astro/config';

// Set SITE_URL to the approved public website origin at build time.
const site = process.env.SITE_URL;

export default defineConfig({
  site,
  build: {
    format: 'directory',
  },
});
