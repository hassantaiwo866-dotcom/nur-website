# Nūr Website — Product Vision

**Status:** Authoritative product vision  
**Specification date:** 16 November 2026  
**Project:** Nūr Website  
**Repository:** `hassantaiwo866-dotcom/nur-website`

---

## 1. Purpose

The Nūr website is the public home of Nūr.

It must perform five jobs, in priority order:

1. **Explain Nūr quickly.** Communicate that Nūr is a system for self-control, attention, recovery and personal growth — not merely a website blocker.
2. **Earn trust.** Explain privacy, safety, limitations and product behaviour honestly.
3. **Convert appropriately.** Support the closed alpha now and downloads when distribution is ready.
4. **Serve users.** Provide support, accountability-partner information and data-request routes.
5. **Establish business credibility.** Present Nūr clearly to potential partners and investors without making the website investor-centred.

The website is a separate project from the Android application. It must not depend on access to private app data.

## 2. Product positioning

**Primary tagline:** Build the person you want to become.

Nūr supports people who want to regain control of their attention, habits and choices.

Its product philosophy follows this cycle:

**Protect → Resist → Recover → Rebuild → Live → Learn → Adapt**

Nūr is not positioned as a cure, a medical service, a replacement for professional care or a system that guarantees perfect self-control.

The website must communicate progress without shame, guilt or fear.

## 3. Audience

The primary audience includes adults who want more control over their phone use, habits, attention and daily behaviour.

Important audience considerations:

- Nigeria and the wider African market are important.
- Many visitors will use mid-range Android devices.
- Mobile networks may be slow or expensive.
- The experience must work well on small screens.
- Nūr should be welcoming to people of different faiths and backgrounds.
- Islamic Mode is optional. Nūr is not exclusively a Muslim product.

## 4. Brand and visual direction

The visual identity should feel calm, premium, safe, refined and quietly optimistic.

It must not resemble a clinical treatment platform, aggressive productivity dashboard or fitness challenge.

### Core dark palette

| Role | Colour |
|---|---|
| Background | `#03140F` |
| Cards | `#0D3023` |
| Accent | `#65D9A0` |
| Primary text | `#F1F7F3` |
| Muted text | `#9AAFA6` |

The light theme should respect the visitor's system preference.

### Visual language

- Refined serif or humanist display typography.
- Clean, readable sans-serif body typography.
- Generous spacing and restrained composition.
- Abstract light, gradual growth and carefully selected real product screenshots.
- A growing companion plant may become a recurring visual metaphor for development.
- Avoid distress-focused stock photography and fabricated testimonials.

### Motion

Motion should be slow and purposeful.

- Respect reduced-motion preferences.
- Avoid unnecessary animation.
- Keep interactions lightweight.
- Disable or reduce nonessential effects when appropriate for low-power devices.

## 5. Sitemap

### Core launch pages

- Home
- How it works
- Privacy and trust
- What Nūr cannot do
- Join the closed alpha
- Help and frequently asked questions
- Safety and support
- Legal information

### Product and supporting pages

- Protection
- Shield and Reset
- Recovery
- Focus
- Mental Digest
- Presence
- Create, Don't Consume
- Commitments
- Accountability
- Insights
- Companion
- Islamic Mode
- For accountability partners
- Journal
- About

### Later pages

- Pricing, once validated
- Press and partnerships
- Data-rights request centre
- Additional language versions

## 6. Homepage structure

The homepage should follow this order:

1. **Hero:** "Build the person you want to become." Explain Nūr in one clear sentence. Include "Join closed alpha" and "See how it works".
2. **Try the pause:** A lightweight three-second Hold demonstration, followed by a calm check-in and a suggested reset.
3. **The Nūr loop:** Protect, Resist, Recover, Rebuild, Live, Learn and Adapt.
4. **Three layers:** Protection, Regulation and Development.
5. **Real product experience:** Use genuine application screenshots, clearly distinguishing available features from planned ones.
6. **Privacy promise:** Explain what is and is not collected, based on verified implementation.
7. **Honest limits:** Explain what Nūr cannot guarantee or replace.
8. **Accountability:** Introduce the partner concept without overstating its current capabilities.
9. **Frequently asked questions.**
10. **Final alpha invitation.**

Do not publish testimonials until genuine users have provided permission to share them.

## 7. Interactive experiences

The website may include lightweight demonstrations:

- Hold: a short pause before an action.
- Reset: a simple breathing exercise.
- Focus: a visual focus-session demonstration.
- Personal path: a short quiz covering focus, protection, recovery, habits and faith.

Quiz answers should remain in the browser. Do not store or transmit them without clear consent.

A website demonstration must never be presented as proof that the equivalent application feature is already implemented.

## 8. Performance and accessibility

The website must be fast, responsive and usable on constrained devices.

Requirements:

- Static-first architecture.
- Lightweight JavaScript.
- Responsive image formats and dimensions.
- Data-saver-conscious design.
- Offline-friendly content where practical.
- A critical first-load budget target below 150 KB.
- WCAG 2.2 AA as the accessibility target.
- Keyboard accessibility and visible focus states.
- Screen-reader support.
- Usability at 200% zoom.

Lighthouse scores above 95 are a target, not a claim of current performance.

## 9. Privacy and data handling

Privacy is a product requirement, not a marketing decoration.

Initial website principles:

- No analytics initially.
- No advertising trackers, fingerprinting or unnecessary cookies.
- Do not collect personal information without a defined purpose.
- Keep website infrastructure separate from application user data.
- Never expose secrets in browser code.
- Use appropriate security headers and a strict Content Security Policy.
- Any waitlist must use a separate, secured data store.
- Waitlist email collection must use double opt-in, unsubscribe support, rate limiting and appropriate access controls.
- Explain data practices accurately before collecting information.

Legal and regulatory requirements must be reviewed before launch, including applicable Nigerian data-protection requirements and the requirements of other markets served.

## 10. Waitlist and alpha access

The initial conversion action is joining the closed alpha.

The proposed waitlist may collect:

- Email address.
- Optional device information.
- Optional areas of interest.

Email verification and clear consent are required.

Do not build a waitlist that silently subscribes visitors to unrelated marketing.

The final alpha installation method must be confirmed before publishing download instructions.

## 11. Accountability and support

The website should explain the purpose of accountability partners and provide a clear route for support.

Public claims about what partners can see must match verified application access controls.

Browsing history must never be promised as partner-visible information.

A data-rights request form and partner invitation flow may be introduced when their backend and application workflows are ready.

## 12. Technical direction

The website is a standalone project.

The current project direction is:

- Astro
- TypeScript
- Static-first rendering
- Markdown or MDX for content where useful
- Edge hosting, with Cloudflare Pages as a candidate
- Serverless functions only where necessary
- A separate backend for waitlist operations
- Automated build, accessibility, performance and link checks

The final hosting, backend and email providers remain implementation decisions.

Do not introduce a complex CMS, analytics platform or unnecessary framework dependencies without a clear need.

## 13. Content and trust rules

The website must never:

- Claim that protection is unbreakable.
- Promise a cure or guaranteed outcome.
- Make medical or therapeutic claims.
- Use shame, fear or demeaning labels.
- Publish fabricated statistics, reviews or testimonials.
- Advertise unvalidated prices.
- Claim privacy capabilities that have not been verified.
- Present planned features as available features.

Use direct, calm language.

Approved tone examples:

- "Be here."
- "You're still growing."
- "Make impulsive bypass harder."

## 14. Language strategy

English is the first website language.

The architecture should allow future support for:

- Hausa
- Yoruba
- Igbo
- Arabic with right-to-left layout
- French

Do not add incomplete translations simply to advertise multilingual support.

## 15. Rollout plan

### Phase 1 — Trustworthy launch foundation

- Home
- How it works
- Privacy and trust
- What Nūr cannot do
- Closed-alpha waitlist
- FAQ
- Legal pages

### Phase 2 — Product depth

- Feature pages
- Interactive demonstrations
- Personal-path quiz
- Journal

### Phase 3 — User services

- Product download links
- Accountability-partner invitation
- Help centre
- Pricing when validated
- Data-rights request process

### Phase 4 — Advanced experience

- Ask Nūr, limited to product guidance and never positioned as therapy
- Additional languages
- Improved personal-path experience

## 16. Decisions still required

The following must be resolved before the relevant features are launched:

1. Final domain and public spelling conventions: Nūr, Nur or both.
2. Approved logo, brand assets and real application screenshots.
3. Alpha installation and distribution method.
4. Privacy contact owner and public contact address.
5. First additional languages after English.
6. How prominently Islamic Mode should appear.
7. Waitlist backend, email provider and hosting provider.
8. Legal review and final privacy/terms content.

## 17. Implementation status

This document describes the intended website.

It does not mean that any listed page, interaction, backend, privacy control or application feature has already been implemented.

Implementation status must be recorded separately and verified against the actual code and the Nūr application repository.
