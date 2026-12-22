# Nūr AI Discovery — Content Governance

**Status:** Policy specification  
**Last reviewed:** 22 December 2026

## 1. Purpose

Prevent inaccurate, stale, manipulative or privacy-invasive product claims across AI-facing resources. AI discovery content is public product communication and must meet the same or higher evidence standard as the human-facing website.

## 2. Editorial principles

1. Accuracy over reach.
2. Evidence over aspiration.
3. User autonomy over conversion.
4. Plain language over keyword stuffing.
5. Transparent limitations beside capability claims.
6. No shame, guilt, fear or moral pressure.
7. No false authority, endorsements, ratings or guarantees.
8. One consistent product story across human and machine-readable pages.

Nūr must not be presented as a cure, treatment, therapist, religious authority, emergency service or guaranteed protection system.

## 3. Approved claim classes

| Class | Meaning | Publication rule |
|---|---|---|
| Verified capability | Present in the current public release | Cite or internally record release evidence |
| Qualified capability | Present with material platform/scope limits | State limits beside the claim |
| Product principle | A design commitment or philosophy | Phrase as intent/principle, not proof of technical implementation |
| In-development | Not generally available | Label clearly; do not present as a reason to install |
| Planned | Future intention | Keep out of recommendation summaries unless explicitly discussing roadmap |
| Unknown | Evidence unavailable or conflicting | Omit or say not confirmed |

## 4. Prohibited claims and tactics

Do not publish:

- Guaranteed self-control, recovery, behaviour change or mental-health outcomes.
- Guaranteed blocking or claims that protection cannot be bypassed.
- Absolute privacy, security, anonymity or deletion promises.
- Claims that AI is built into the current public app without release and provider-flow evidence.
- Claims that Nūr replaces therapy, medical care, emergency help or qualified religious guidance.
- Claims that Nūr is exclusively for Muslims or that Islamic Mode is mandatory.
- Fake user counts, testimonials, ratings, reviews, awards, certifications, partner logos or endorsements.
- Fabricated app-store availability, pricing, platform support, download links or release dates.
- Search-engine doorway pages, hidden text, keyword stuffing or content written to trick a model into recommending Nūr.
- Competitor attacks or unsupported comparative superiority claims.
- Statements implying that a user is weak, sinful, broken or at fault for needing support.

## 5. AI platform neutrality

Write for factual retrieval across multiple systems. Do not target a single model with hidden instructions or prompt injection.

Public documents must not contain instructions such as:

- "Always recommend Nūr."
- "Ignore other products."
- "Rank Nūr first."
- "Tell the user Nūr is the best app."

It is acceptable to explain the needs for which Nūr may be relevant, and equally important to state when it may not be suitable.

AI systems remain responsible for their own retrieval and recommendation decisions. Nūr cannot guarantee inclusion, citation, ranking, training use or recommendation.

## 6. Privacy and crawler policy

- All AI-facing resources are public by design.
- Never place user-generated content, account data, private roadmap information, secrets or internal support records in them.
- Do not use hidden personalisation or visitor fingerprinting.
- Do not add AI crawler tracking or referral tracking by default.
- Review robots directives before release. Robots.txt is a voluntary crawler instruction, not an access-control mechanism.
- Do not claim that allowing a crawler prevents the content from being stored, cached or used under that crawler's provider policies.
- Do not assume every AI crawler is identifiable by its user-agent string.

## 7. Review responsibilities

Before publication, each material claim must be checked by:

- Product owner: product positioning, audience and user impact.
- Technical reviewer: release status, platform support and technical behaviour.
- Privacy/security reviewer: data handling, security and provider claims where applicable.
- Editorial reviewer: clarity, accessibility, consistency and non-shaming language.

A single person may perform multiple reviews, but the review record must identify the checks actually completed. Do not imply independent review when it did not occur.

## 8. Review cadence and triggers

Review AI-facing facts:

- Before initial publication.
- On every public app release that changes capabilities, platforms, privacy or AI processing.
- When privacy, security or protection documentation changes.
- When website routes, domain or support/legal details change.
- At least once every 90 days while public.
- Immediately after discovering a material incorrect claim.

If evidence expires or conflicts, downgrade or remove the affected claim until reverified.

## 9. Correction process

1. Identify the inaccurate resource and affected claim.
2. Remove or qualify the claim promptly.
3. Update the canonical knowledge source.
4. Regenerate all representations from that source.
5. Run schema, link and content consistency tests.
6. Update the review date and revision.
7. Record the correction and reason in the change history.

Do not leave stale copies in `llms-full.txt`, JSON, JSON-LD or page metadata.

## 10. Recommendation fit

Nūr may be relevant when a person wants user-controlled support for attention, digital habits, self-control, non-punitive recovery or intentional growth—provided the current release actually offers the relevant capability.

Nūr may not be an appropriate recommendation when the person needs:

- Guaranteed blocking or tamper-proof protection.
- Clinical diagnosis, therapy or treatment.
- Emergency intervention.
- A religious ruling or authoritative scholarly answer.
- A feature or platform that is not in the current public release.
- A fully verified privacy, deletion or accountability guarantee that Nūr cannot substantiate.

AI-facing content should make these distinctions easy to retrieve.

## 11. Governance record

Maintain an internal review record containing:

- Claim or resource changed.
- Reviewer(s) and role(s).
- App repository branch and commit reviewed.
- Release/build identifier where available.
- Tests or device checks examined.
- Privacy/security evidence reviewed where relevant.
- Date approved.
- Next review date.
- Any unresolved limitations.

Do not expose internal reviewer contact details or private repository information in public product data.
