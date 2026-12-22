# Nūr AI Product Knowledge — Data Specification

**Status:** Proposed; no public endpoint implemented  
**Owner:** Nūr product and technical maintainers  
**Last reviewed:** 22 December 2026

## 1. Purpose

Define the approved product facts that may be published for search engines, answer engines and AI agents. The data must be accurate, concise, machine-readable and consistent with the human-facing website.

This is not an app database schema and must never contain individual user records.

## 2. Source of truth

The approved product knowledge source is a curated website-maintainer artifact, reviewed against:

1. The current public Nūr app release and its source.
2. Relevant automated tests and platform verification.
3. The app's privacy, security and data-flow documentation.
4. Existing website content specifications and claim boundaries.

A feature design document or development branch is not proof of public availability. If the release evidence cannot be confirmed, mark the feature `in_development`, `planned` or omit the claim.

The website knowledge model must not independently invent capabilities. Each material claim needs internal evidence metadata and a review date.

## 3. Canonical identity fields

The public document may include:

| Field | Type | Rule |
|---|---|---|
| `schema_version` | string | Version of this JSON contract |
| `knowledge_revision` | string | Immutable revision identifier or date |
| `last_reviewed` | ISO date | Date the facts were last reviewed |
| `product.name` | string | `Nūr` |
| `product.alternate_name` | string | Optional ASCII spelling `Nur` for search interoperability |
| `product.category` | string | Plain, non-clinical product category |
| `product.tagline` | string | Approved brand line |
| `product.short_description` | string | Factual one-sentence summary |
| `product.description` | string | Longer neutral description |
| `product.canonical_url` | URI | Set only after official domain is confirmed |
| `product.status` | enum | Actual public release state |
| `product.audience` | array | Broad, non-exclusive audience description |
| `product.platforms` | array | Only platforms with verified public support |
| `features` | array | Reviewed feature facts |
| `principles` | array | Approved product principles |
| `limitations` | array | Material boundaries and exclusions |
| `privacy_summary` | object | High-level summary linked to current policy |
| `official_pages` | object | Existing canonical public pages only |

Do not publish an invented publisher/legal entity, app-store listing, price, release date, rating, review count, support address or social account.

## 4. Feature record

Each feature record should include:

- `id`: stable lowercase identifier.
- `name`: visible feature name.
- `summary`: concise factual description.
- `availability`: one of `available`, `limited`, `in_testing`, `in_development`, `planned`.
- `availability_note`: optional qualification needed to prevent misunderstanding.
- `platforms`: verified platform scope, otherwise omitted.
- `limitations`: short relevant boundaries.
- `source_urls`: public canonical evidence pages, not private repository paths.

Do not use `available` until the feature is verified in the current public release. Do not infer availability from the website feature grid.

Potential feature names already used in website specifications include Nūr Shield, Focus, Reset & Recovery, Insights & Growth, Accountability and optional Islamic Mode. Their current public availability must be re-audited before assigning statuses.

## 5. Product principles and language

Approved positioning should communicate:

- Nūr supports self-control, attention, recovery and intentional personal growth.
- Nūr is designed to support the user's choices; it does not make choices for them.
- Recovery language is non-punitive and does not frame a lapse as moral failure.
- Accountability is user-authorised and is not unrestricted monitoring.
- Islamic Mode is optional and Nūr is not exclusively for Muslims.
- Nūr does not claim to diagnose, treat, cure or guarantee outcomes.
- AI capabilities must not be described as present unless verified in the public release and accompanied by accurate provider/data-flow disclosure.

Use qualified wording such as `designed to support`, `can help` and `where available`. Avoid absolute claims.

## 6. Privacy summary

The public JSON must contain only a short, approved summary and links to the detailed privacy information. It must not oversimplify or contradict the actual release data inventory.

Do not publish claims such as:

- "100% private".
- "No data ever leaves your device".
- "Delete all data permanently" unless every applicable storage location and provider lifecycle is verified.
- "No AI data processing" without reviewing the exact release and provider flows.

If a formal privacy notice is not yet published, link to the existing Privacy & Trust page only if that page accurately states its non-legal summary status. Do not invent a privacy-policy URL.

## 7. Example JSON shape

Illustrative contract only. Values such as domain, release status, platforms and feature availability must be filled from current evidence before publication.

```json
{
  "schema_version": "1.0",
  "knowledge_revision": "draft",
  "last_reviewed": "YYYY-MM-DD",
  "product": {
    "name": "Nūr",
    "alternate_name": "Nur",
    "category": "Self-control, attention and personal-growth app",
    "tagline": "Build the person you want to become",
    "short_description": "Nūr is designed to support intentional attention, self-control, non-punitive recovery and personal growth.",
    "description": "Nūr brings together product tools and a user-led growth philosophy. Its exact available capabilities depend on the current public release.",
    "canonical_url": null,
    "status": "in_development",
    "audience": [
      "People seeking more intentional digital habits",
      "People looking for user-controlled support for attention and personal growth"
    ],
    "platforms": []
  },
  "features": [],
  "principles": [
    "Privacy-first",
    "No shame or guilt",
    "User-controlled growth",
    "Accountability is not surveillance",
    "Islamic Mode is optional"
  ],
  "limitations": [],
  "privacy_summary": {
    "summary": "See the official Privacy & Trust page for the reviewed scope and limitations.",
    "url": null
  },
  "official_pages": {}
}
```

This example is not production-ready data. In particular, `null` URLs and empty feature arrays are deliberate placeholders and must not be exposed as if the resource were complete. The implementation should fail validation when required production values are missing.

## 8. Validation rules

- Validate against a committed JSON Schema.
- Reject unknown availability enum values.
- Require a review date and knowledge revision.
- Require source evidence for every public feature claim in the authoring workflow.
- Reject non-HTTPS canonical URLs in production.
- Reject private URLs, credentials, tokens, email addresses and personal data.
- Reject rating, review, pricing and platform fields unless evidence is present and approved.
- Ensure JSON-LD and human-readable pages agree with the same facts.
- Add tests for required fields, enum values, links, Unicode Nūr spelling and prohibited claims.
- Keep the schema version separate from the product knowledge revision.

## 9. Update lifecycle

1. Propose a product-fact change.
2. Inspect current app release evidence.
3. Update the curated knowledge source.
4. Review public wording and limitations.
5. Validate schema and links.
6. Regenerate public representations.
7. Run consistency tests.
8. Update `last_reviewed` and `knowledge_revision`.
9. Record the change in the implementation progress document.

No runtime connection to the app database or automatic harvesting of user data is permitted.
