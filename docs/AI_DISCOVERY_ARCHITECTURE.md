# Nūr AI Discovery Layer — Architecture

**Status:** Proposed architecture; documentation baseline only  
**Repository:** `hassantaiwo866-dotcom/nur-website`  
**Target branch:** `feature/ai-discovery-foundation`  
**Parent website branch:** `feature/website-design-system`  
**Last reviewed:** 22 December 2026

## 1. Purpose

Add an AI-discovery layer to the existing Nūr website so search engines, answer engines and AI agents can find authoritative, current, machine-readable information about Nūr, understand its actual scope and limitations, and cite the canonical public pages when relevant.

The goal is accurate discovery and informed recommendations—not to manipulate rankings, compel recommendations, impersonate users, or guarantee that any AI platform will mention Nūr.

The layer is public, read-only and informational. It is not an AI agent, an MCP server, an account system, an app backend, or a channel into Nūr user data.

## 2. Product and brand constraints

All public information must preserve Nūr's documented principles:

- Privacy-first and data minimisation.
- No shame, guilt, fear-based persuasion or moral judgement.
- User-controlled goals, settings and sharing.
- Accountability is authorised sharing, not surveillance.
- Islamic Mode is optional; Nūr is not Muslim-only and does not claim religious authority.
- AI is not assumed to be present in the public app release. Any AI capability must be confirmed against the exact release and its provider/data flows before publication.
- Never promise guaranteed blocking, recovery, self-control, health outcomes, security or complete data deletion.
- Distinguish implemented, limited, testing, in-development and planned capabilities.

The existing `docs/WHAT_NUR_CANNOT_DO_SPEC.md` and `docs/PRIVACY_TRUST_SECTION_SPEC.md` remain the authority for public claim boundaries. This architecture does not override them.

## 3. Architecture overview

The existing human-facing website remains the canonical public source. The AI layer exposes carefully curated representations of the same approved facts.

```text
                         Public internet
                               |
             +-----------------+-----------------+
             |                 |                 |
        Search crawlers   Answer engines    AI agents
             |                 |                 |
             +-----------------+-----------------+
                               |
                    Existing Nūr website
                               |
              +----------------+----------------+
              |                |                |
         Human pages      AI discovery      Structured
         and FAQs         documents         product data
              |          /for-ai/            JSON endpoint
              |          /llms.txt           Schema.org
              |          /llms-full.txt
              +----------------+----------------+
                               |
                  Approved product knowledge
                               |
               Evidence, review and claim governance
                               |
                 Verified app release + website docs
```

### Core rule

There must be one governed set of product facts. Do not create a separate AI-only product story that can drift away from the human website.

## 4. Public surfaces

Initial surfaces are static, public, read-only resources:

| Surface | Proposed URL | Responsibility |
|---|---|---|
| AI information page | `/for-ai/` | Human-readable explanation of how to interpret Nūr's official information |
| AI index | `/llms.txt` | Short map of canonical pages and resources |
| Extended AI guide | `/llms-full.txt` | Detailed, plain-text product description and boundaries |
| Product facts | `/data/nur-product.json` | Versioned, structured product facts |
| Sitemap | `/sitemap-index.xml` or framework-generated canonical sitemap | Discoverable public URLs; exact output depends on reconciled Astro configuration |
| Robots policy | `/robots.txt` | Transparent crawler policy and sitemap reference |
| Structured page metadata | Canonical HTML pages | Schema.org JSON-LD where the entity type and fields are truthful |

The `llms.txt` convention is an emerging convention, not a guaranteed standard or a guarantee that a model will fetch or use the file. Treat it as a helpful index, not a ranking mechanism.

The JSON resource is a public product-information document. It must not expose credentials, internal operational details, private roadmap notes, app-user data, analytics, account identifiers or secrets.

## 5. Information model

Maintain a single reviewed product knowledge model with:

- Stable product identifier and official name.
- Canonical website URL (configured only after the domain is confirmed).
- Short and long descriptions.
- Intended audience and appropriate use cases.
- Feature names, descriptions and availability labels.
- Supported platforms only when verified.
- Privacy and data-handling summary linked to detailed policy.
- Known limitations and exclusions.
- Optional Islamic Mode explanation and religious boundaries.
- Current release/status date and knowledge revision.
- Canonical source links for each material claim.

Every capability claim must carry internal evidence metadata in the authoring source or review record: source repository/branch/commit, inspected file or test, review date, reviewer and publication status. Do not expose private source paths or internal notes in the public JSON unless deliberately approved.

The public JSON should expose only approved facts and public evidence URLs. A missing fact should be omitted or stated as unknown—not guessed.

## 6. Claim lifecycle and evidence

Use these public availability states consistently:

- `available`: verified in the current public release.
- `limited`: implemented with material scope or platform constraints.
- `in_testing`: restricted test availability.
- `in_development`: not generally available.
- `planned`: intended future work, not implemented.

Before publication or material update:

1. Inspect the current Nūr app release branch, source and relevant tests.
2. Confirm the actual release/build that public users can obtain.
3. Check privacy, security and provider data flows for claims about data handling or AI.
4. Confirm supported platform/device boundaries.
5. Compare each statement against existing website specifications.
6. Record evidence and review date.
7. Obtain product/technical approval for material claims.
8. Publish and update the knowledge revision date.

Do not treat a passing unit test, a development branch, a design specification or an unmerged change as proof that a capability is available to public users.

## 7. Discovery and indexing policy

- Keep public informational pages crawlable.
- Publish canonical URLs and a valid sitemap.
- Use accurate page titles, descriptions, headings and internal links.
- Use descriptive anchor text and accessible HTML.
- Do not block legitimate crawlers by accident.
- Do not blanket-allow every AI crawler without considering the content and policy implications. Crawler access is a deliberate site-owner policy; robots.txt is advisory and does not provide access control.
- Never put private or sensitive information on a crawlable URL.
- Do not create doorway pages, keyword-stuffed text, hidden content, fake reviews, fake ratings, fake downloads or fabricated third-party endorsements.
- Do not claim that crawler access equals model training, indexing, retrieval or recommendation.

## 8. Structured data

Use Schema.org only where the page content supports the chosen type and fields. A `SoftwareApplication` description may be appropriate after the product identity, operating systems, application category and public availability are verified.

Rules:

- JSON-LD must agree with visible page content.
- Do not invent aggregate ratings, review counts, prices, offers, download links, publisher details or operating-system support.
- Do not mark up unavailable features as current product functionality.
- Validate generated JSON-LD and check search-engine structured-data guidance before release.
- Structured data improves machine interpretation; it does not guarantee rich results or recommendations.

## 9. Privacy and security boundaries

The AI discovery layer:

- Is public and contains no personalisation.
- Does not connect to Supabase or the app database.
- Does not accept user prompts, account credentials or app activity.
- Does not expose browsing history, recovery history, focus sessions, accountability records or other user data.
- Does not add analytics, tracking pixels, advertising scripts, cookies or third-party embeds.
- Does not create an AI chat interface.
- Does not make outbound requests to AI providers.
- Does not create an agent registration or identity system.

If a future feature requires any of these, it needs a separate product, threat-model, privacy and security review.

## 10. Technical implementation constraints

The GitHub repository has previously been found without a complete Astro scaffold on `main` and with only documentation/source fragments on `feature/website-design-system`. A local Astro 7.4.13 project was reported, but the local manifest, lockfile, configuration and working tree must be reconciled before implementation.

Therefore:

- Do not recreate or guess `package.json`, lockfiles, Astro config, scripts or deployment configuration.
- Inspect the user's local repository status and preserve all modified/untracked work.
- Reconcile the actual Astro scaffold into the agreed working branch first.
- Follow the real routing, static output and test conventions once verified.
- Prefer build-time/static output for public resources.
- Keep pages useful when JavaScript is disabled.
- Preserve the website's lightweight, static-first, mobile-first direction and no-tracking baseline.

## 11. Non-goals for the first release

- MCP server or agent-to-agent protocol.
- Authenticated agent API.
- User-specific recommendation API.
- Chatbot or AI assistant on the website.
- Agent marketplace, affiliate network or paid placement.
- Automated outreach to AI vendors.
- Scraping private AI conversations or tracking individual referrals.
- Claims of guaranteed inclusion in AI answers.

These can be reconsidered only with a concrete need, documented threat model and approval.

## 12. Acceptance criteria

The first implementation is ready for review when:

1. The Astro scaffold and working tree are reconciled without loss of local work.
2. The `/for-ai/` page is accessible, responsive and linked appropriately.
3. `/llms.txt`, `/llms-full.txt` and `/data/nur-product.json` are served from canonical, stable URLs.
4. The three machine-readable resources derive from the approved product knowledge source or have automated consistency checks.
5. All claims are evidence-reviewed and carry an explicit knowledge revision date.
6. JSON parses and validates against a documented schema.
7. Sitemap and robots output reflect actual production URLs and policy.
8. Structured data matches visible content and passes relevant validators.
9. No analytics, tracking, user-data access or AI-provider calls are introduced.
10. Build, route, link, accessibility, responsive and output tests pass.
11. Documentation records exact commands, commit and test results.
12. No recommendation, indexing or ranking outcome is claimed as guaranteed.

## 13. Related documents

- `docs/AI_PRODUCT_KNOWLEDGE_SPEC.md`
- `docs/AI_CONTENT_GOVERNANCE.md`
- `docs/AI_DISCOVERY_IMPLEMENTATION.md`
- `docs/INFORMATION_ARCHITECTURE.md`
- `docs/COMPONENT_ARCHITECTURE.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/PRIVACY_TRUST_SECTION_SPEC.md`
- `docs/WHAT_NUR_CANNOT_DO_SPEC.md`
- `docs/IMPLEMENTATION_PROGRESS.md`
