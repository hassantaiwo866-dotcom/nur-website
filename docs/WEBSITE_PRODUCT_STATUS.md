# Nūr Website — Application Product Status

**Purpose:** Public-claims control for the Nūr website  
**Status:** Initial evidence-based assessment  
**Assessment date:** 25 November 2026  
**Application repository:** https://github.com/hassantaiwo866-dotcom/N-r  
**Reviewed branch:** `integration/alpha-readiness`  
**Website repository:** `hassantaiwo866-dotcom/nur-website`

**Website waitlist note (updated 2026-12-30):** The website repository now contains a separate early-access waitlist reference implementation (`services/waitlist-api`, `/waitlist/` page). It is **implemented locally / tested locally / not deployed / not publicly operational**; public registration is inactive, real email delivery is unverified, hosting/persistent storage is unverified, and privacy/legal approval is outstanding. See `docs/WAITLIST_ARCHITECTURE.md` and `docs/DEPLOYMENT_READINESS.md`. This does not change the application feature statuses assessed below.

---

## 1. Why this document exists

The website must describe the Nūr application accurately.

A feature appearing in a product vision, roadmap, design, screen, branch or commit does not prove that the feature is complete or reliable.

This document separates:

- Implemented foundations supported by inspected source.
- Features whose reliability or complete user journey remains unverified.
- Planned capabilities that must not be advertised as available.

This is an initial assessment, not a permanent certification. Recheck the application repository before each major public release.

## 2. Evidence standard

Use these status definitions:

| Status | Meaning |
|---|---|
| Implemented foundation | Relevant source code exists and its basic behaviour is supported by inspected tests or implementation evidence. |
| Partially implemented | Some components exist, but the complete user journey or reliability is not established. |
| Verification required | Code exists, but important tests, security checks or real-device behaviour remain unverified. |
| Planned | Described in product or engineering documentation without sufficient evidence of implementation. |
| Not established | Available evidence does not justify making the claim. |

A passing unit test does not establish real-world reliability, security or compatibility across devices.

## 3. Feature status

### 3.1 Focus

**Status: Implemented foundation**

Evidence inspected:

- `lib/services/focus_session_service.dart`
- `test/protection_service_test.dart` was inspected for protection state, not Focus behaviour.
- Focus session persistence implementation stores an active session locally.
- Session data includes task, intention, target duration, elapsed duration, start time and mode.

Website treatment:

- Nūr includes a Focus experience.
- Describe focus sessions and intentional work at a high level.
- Do not promise cross-device synchronisation, advanced analytics or complete adaptive intelligence without further evidence.

Further verification:

- Inspect the current Focus screens and their tests.
- Verify pause, resume, completion, interruption and restart behaviour.
- Verify how completed sessions connect to activity and Progress.

### 3.2 Activity and growth recording

**Status: Implemented foundation**

Evidence inspected:

- `lib/services/activity_service.dart`
- The service stores completed activity records locally.
- Records include activity type, name, duration and completion time.
- Existing implementation normalizes earlier records and avoids duplicate activity IDs.
- The implementation audit records connections between activity, Home and Progress.

Website treatment:

- It is reasonable to describe Nūr as supporting activity recording and personal progress.
- Do not claim that every growth metric or advanced analytics feature is complete.

Further verification:

- Re-run relevant tests on the current integration branch.
- Verify all activity types and dashboard calculations.

### 3.3 Recovery

**Status: Implemented foundation; broader recovery system requires verification**

Evidence inspected:

- `lib/services/recovery_feedback_service.dart`
- Optional helpfulness feedback is stored locally.
- Ratings are validated from 1 to 5.
- Feedback can be updated for an existing session.

Website treatment:

- Describe recovery as an important part of Nūr's product philosophy.
- Explain that Nūr aims to help users return to intentional action without shame.
- Do not describe the product as therapy or a medical intervention.
- Do not claim that adaptive recovery recommendations are fully validated.

Further verification:

- Inspect Reset and Recovery screens.
- Verify the complete recovery flow and its connection to activity records.
- Verify optional feedback behaviour and error states.

### 3.4 Website protection and Nūr Shield

**Status: Partially implemented; reliability verification required**

Evidence inspected:

- `lib/services/protection_service.dart`
- `lib/services/protection_engine_service.dart`
- `lib/services/dns_filter_service.dart`
- Protection settings persist locally.
- Domain matching includes built-in blocked domains and user-defined blocked websites.
- The implementation audit records DNS/VPN engineering work.

Important limitation:

A domain-filtering foundation does not establish complete device-wide protection or universal resistance to bypass.

The application roadmap still requires further validation of:

- IPv4 and IPv6 behaviour.
- Private DNS and alternative DNS routes.
- DoH and DoT.
- QUIC/HTTP3 and alternative network paths.
- Direct IP access.
- Wi-Fi/mobile transitions.
- VPN interruption and permission revocation.
- Device restart and recovery.
- Physical-device reliability.

Website treatment:

- Nūr includes a website-protection foundation.
- Explain protection honestly and avoid implying that all explicit content is blocked.
- Never use "unbreakable", "impossible to bypass" or equivalent claims.
- Do not claim complete device-wide protection until the relevant reliability tests pass.

### 3.5 Accountability

**Status: Partially implemented; complete lifecycle verification required**

Evidence inspected:

- `lib/services/accountability_service.dart`
- Local partner storage exists.
- Cloud-related invitation and partner operations are present in the inspected service.
- The implementation audit records local partner models and screens.

Not yet established by the inspected evidence:

- A complete two-device invitation and acceptance journey.
- Owner approval and partner access restrictions across all relevant operations.
- Reliable revocation and re-invitation.
- Complete RLS and negative-access test coverage.
- The exact information a partner can see in every state.

Website treatment:

- Accountability is part of Nūr's intended product experience.
- Describe the concept carefully.
- Do not promise a complete partner experience or specific visibility controls until the full workflow and permissions are verified.
- Never imply that partners can monitor browsing history.

### 3.6 Islamic Mode

**Status: Implemented local foundation**

Evidence inspected:

- `lib/services/islamic_mode_service.dart`
- `test/islamic_mode_test.dart`
- Islamic Mode is disabled by default.
- The user can enable it and save an intention.
- The inspected service stores preferences locally.
- The test covers saving, reloading and clearing the profile.

Website treatment:

- Present Islamic Mode as an optional part of Nūr.
- Do not make it the identity of the entire product.
- Do not imply that Nūr provides religious rulings or replaces qualified Islamic scholarship.

Further verification:

- Recheck the current screen and all Islamic Mode content.
- Verify any additional religious-practice data and its privacy treatment.

### 3.7 Privacy, export and deletion

**Status: Partially implemented; completeness not established**

Evidence inspected:

- `lib/services/privacy_service.dart`
- `test/privacy_service_test.dart`
- The inspected service supports local data export.
- The export identifies its scope as `local_device`.
- A local deletion method removes the keys declared in its inventory.
- Analytics preference defaults to disabled.

Important limitation:

The Phase 0 data inventory identifies additional personal and operational keys that are not included in the inspected `PrivacyService` inventory.

The current local export must not be described as a complete export of every local and remote record.

Local deletion must not be described as complete account or cloud deletion.

Website treatment:

- Explain privacy principles and actual data handling.
- Do not claim complete data portability or universal deletion.
- Do not claim that every record across devices, services and remote storage can already be exported or deleted.
- Publish precise data-rights instructions only after the complete process is verified.

Further verification:

- Reconcile all local storage keys.
- Separate personal-data export from protection-configuration handling.
- Verify remote account deletion, retention and Supabase access.
- Test failure and partial-deletion behaviour.
- Update the privacy inventory and tests.

### 3.8 Companion and adaptive intelligence

**Status: Implementation and maturity require separate verification**

The product documentation describes a Companion and adaptive personal-growth experience.

Some supporting services and local data structures exist in the inspected repository.

This does not establish that the full adaptive intelligence experience is complete, reliable or ready for public claims.

Website treatment:

- Describe the broader vision only as future direction where appropriate.
- Do not promise mature AI coaching, diagnosis or guaranteed personalization.
- Do not imply that planned AI capabilities are already available.

### 3.9 Hold, Reset and browser demonstrations

**Status: Website demonstration is a separate deliverable**

The website specification proposes a three-second Hold demonstration, a breathing Reset and a Focus visual.

These are website experiences unless the corresponding application implementation is separately verified.

Website treatment:

- Clearly label browser demonstrations as demonstrations.
- Do not imply that interacting with a browser demo activates Android protection or saves app progress.
- Do not collect demo answers without clear consent.

## 4. Public claims allowed at this stage

Subject to final copy review, the website may communicate:

- Nūr is designed to support self-control, attention, recovery and personal growth.
- Nūr is more than a website blocker.
- Nūr includes a Focus experience and local activity-recording foundations.
- Nūr includes a developing website-protection system.
- Recovery and growth are central to the product philosophy.
- Islamic Mode is optional.
- Nūr is being developed with privacy and user control as core principles.

## 5. Claims that must remain unpublished

Do not claim:

- Unbreakable or impossible-to-bypass protection.
- Complete blocking of every explicit website, application or content source.
- Fully validated device-wide lockdown.
- Complete accountability partner workflows and permissions.
- Complete export and deletion across all local and remote data.
- Mature AI-powered personal coaching.
- Guaranteed behavioural or recovery outcomes.
- Medical, therapeutic or diagnostic benefits.
- A production-ready alpha or public release without release evidence.

## 6. Release evidence required

Before changing a feature's public status, collect the relevant evidence.

| Area | Required evidence |
|---|---|
| Focus | Current tests and complete session lifecycle verification |
| Activity and Progress | Tests for recording, aggregation and refresh |
| Recovery | End-to-end flow and feedback tests |
| Protection | Automated tests, physical-device matrix and documented bypass limitations |
| Accountability | Two-device lifecycle, RLS and negative-access tests |
| Islamic Mode | Current screen tests and data-handling review |
| Privacy | Complete storage inventory, export/deletion tests and remote-data review |
| Website | Build, accessibility, performance, security and link checks |

The application roadmap identifies Phase 0 and subsequent engineering gates that must be closed with evidence.

Do not treat planned work as completed simply because the roadmap describes it.

## 7. Source documents reviewed

Application repository, branch `integration/alpha-readiness`:

- `docs/NUR_BUILD_ROADMAP.md`
- `docs/NUR_COMPLETE_PRODUCT_VISION_AND_BUILD_ROADMAP.md`
- `docs/NUR_GITHUB_IMPLEMENTATION_AUDIT.md`
- `docs/PHASE_0_DATA_STORAGE_INVENTORY.md`
- `docs/PHASE_0_REPOSITORY_STABILISATION.md`
- `docs/PHASE_0_FILE_RECONCILIATION_PLAN.md`

Relevant source inspected:

- `lib/services/protection_service.dart`
- `lib/services/protection_engine_service.dart`
- `lib/services/dns_filter_service.dart`
- `lib/services/focus_session_service.dart`
- `lib/services/activity_service.dart`
- `lib/services/recovery_feedback_service.dart`
- `lib/services/accountability_service.dart`
- `lib/services/privacy_service.dart`
- `lib/services/islamic_mode_service.dart`

Relevant tests inspected:

- `test/protection_service_test.dart`
- `test/privacy_service_test.dart`
- `test/islamic_mode_test.dart`

This assessment records source inspection, not a fresh execution of the application's complete test suite.

## 8. Maintenance rule

Update this document whenever an application feature materially changes.

Every status change must include:

1. The relevant branch and commit.
2. Source files changed.
3. Tests executed and exact results.
4. Any physical-device or security verification.
5. Remaining limitations.
6. The corresponding application documentation update.

The website must always reflect verified application behaviour, not assumptions or aspirations.
