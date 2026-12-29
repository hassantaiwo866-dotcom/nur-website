// @ts-check
import { defineConfig } from 'astro/config';

// Set SITE_URL in the deployment environment (for example: https://nur.example).
// This enables correct canonical URLs and social metadata when a final domain is approved.
const site = process.env.SITE_URL;

export default defineConfig({
  site,
  build: {
    format: 'directory',
  },
});
