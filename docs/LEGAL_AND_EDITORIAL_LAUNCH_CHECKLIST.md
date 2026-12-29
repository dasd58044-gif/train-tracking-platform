# TrainBondhu — Legal, Privacy & Editorial Launch Checklist

**Status:** Internal launch checklist. This is not legal advice, a legal opinion, or a guarantee that the website complies with every law or platform policy.

TrainBondhu is an independent train-information project. It must not be represented as Bangladesh Railway, its agent, an authorized ticket seller, or an official live-tracking service unless a written authorization actually exists.

## 1. Responsible operator — launch blocker

- [ ] A responsible adult or legally capable registered entity is formally identified as the website operator/publisher.
- [ ] Publish the operator's accurate legal name, service address (where legally required), and monitored contact email.
- [ ] Have a Bangladesh-qualified lawyer review the Terms, Privacy Policy, Disclaimer, Copyright, and complaint process.
- [ ] Do not invent a company, registration number, office address, phone number, or legal representative.
- [ ] Contracts, business registration, payment/ad accounts, tax matters, and legal correspondence must be handled by the responsible adult/entity where required.

## 2. Bangladesh legal review

The ICT Division's official laws directory lists the following 2026 legislation:
- Personal Data Protection Act, 2026
- National Data Management Act, 2026
- Cyber Security Act, 2026
- Cyber Security (Amendment) Act, 2026

The lawyer must verify the current Gazette text, commencement, rules, amendments, territorial scope, and how each provision applies to the actual operation. Also review the Copyright Act, 2023 and applicable defamation/publication laws. A disclaimer does not remove duties to publish carefully, correct errors, respect rights, or respond to lawful requests.

Official directory: https://ictd.gov.bd/pages/laws

## 3. Privacy and personal data — launch blocker

- [ ] Create a real data inventory covering Vercel/hosting, Supabase/Auth/Database, security logs, analytics, contact messages, advertising providers, and any external image/ad hosts.
- [ ] Record what is collected, why, legal basis, recipients/processors, processing locations, retention periods, deletion process, and user request process.
- [ ] Verify whether provider/server logs contain IP addresses, user-agent strings, request URLs, cookies, or identifiers; disclose actual practices, not assumptions.
- [ ] Publish the real operator/data-controller identity and a monitored privacy contact.
- [ ] Configure appropriate consent and preference controls before enabling advertising/analytics that require them.
- [ ] Do not claim that data is not collected, shared, sold, or retained unless the live configuration and contracts support that statement.

### Community passenger reports

COMMUNITY_REPORTS_ENABLED must remain unset/false by default.

Do not enable this feature until all of the following are completed:
- [ ] Legal review of IP/user-agent-derived HMAC processing and the privacy notice.
- [ ] Clear user notice and a recorded notice-version/acceptance process where required.
- [ ] A defined and technically enforced retention/deletion schedule.
- [ ] Abuse/rate-limit testing, spoofing assessment, moderator training, and a correction/complaint path.
- [ ] Manual review before publication. A distinct pseudonymous hash is not proof of a distinct real-world person.
- [ ] Public wording clearly says reports are user-submitted and are not official GPS/TTMS data.

The feature is disabled by default in the application. Do not switch it on simply to make the tracking page look active.

## 4. Train data and live tracking

- [ ] Use official/publicly authorized source documents and retain source name, URL, effective date, import batch, and verification evidence.
- [ ] Confirm every timetable's effective period and operating days before publication.
- [ ] Do not scrape, reverse engineer, or use private railway/provider feeds without written permission.
- [ ] Show live location only when a legitimately authorized source is configured and data is fresh; display source and observation time.
- [ ] Never present a timetable-derived estimate, community report, demo point, or stale observation as an official live train position.
- [ ] Keep the independent/non-affiliation notice visible.

## 5. Copyright, trademarks and publication

- [ ] Use original, public-domain, or properly licensed images, fonts, icons, maps, and other media; keep licence/permission records.
- [ ] Attribution alone does not create permission to reuse copyrighted material.
- [ ] Do not use Bangladesh Railway/government logos, official visual identity, or wording that implies an endorsement or partnership without permission.
- [ ] Do not publish unverified accusations about a person or organization. Keep evidence, neutral wording, and a correction process.
- [ ] Cite primary sources close to time-sensitive claims and state when a source is historical or not definitive.
- [ ] Review all seven blog articles, FAQs, tables, graphics, structured data, and external links before publication; update or remove outdated material.

## 6. Advertising and AdSense

Current AdSlot placements are custom placeholders; they are not an AdSense integration.

Before adding AdSense:
- [ ] Confirm the adult/eligible account holder and payment/tax setup under Google's current terms.
- [ ] Review the current Google Publisher Policies and AdSense Program Policies.
- [ ] Never click your own ads, buy artificial traffic, encourage clicks, or make ads look like navigation/content.
- [ ] Do not assume every utility/search/tracking page is suitable for AdSense; Google's policy restricts ads on non-content-based pages. Place ads only where the page has genuine, substantial publisher content and the placement is policy-compliant.
- [ ] Update the Privacy Policy to describe Google's actual use of cookies, web beacons, IP addresses and identifiers when Google tags are enabled.
- [ ] For EEA/UK/Switzerland users, check Google's current certified-CMP/TCF consent requirements and provide a way to revisit or withdraw consent where required.
- [ ] Clearly label paid/custom placements and review advertiser, creative rights, landing page, and destination safety.

Official references:
- https://support.google.com/adsense/answer/48182
- https://support.google.com/publisherpolicies/answer/10437794
- https://support.google.com/adsense/answer/16918505
- https://policies.google.com/technologies/partner-sites

## 7. Security and operational controls

- [ ] Keep Supabase secret/service keys server-side only; never commit secrets or put them in NEXT_PUBLIC_* variables.
- [ ] Verify the exact intended Supabase project before applying migrations; do not modify an old backup project.
- [ ] Review RLS, grants, SECURITY DEFINER functions, admin permissions, audit logging, CSRF/origin checks, and internal ingestion signatures.
- [ ] Use a least-privilege adult-admin account and MFA where available; do not share credentials in chat or source control.
- [ ] Back up the database before migrations; review migration SQL and test on a non-production project first.
- [ ] Define incident response, backup restoration, access revocation, and security-contact procedures.

## 8. Release gate

- [ ] All GitHub Actions checks pass: tests, TypeScript, and production build.
- [ ] Review the exact PR diff and ensure no accidental secrets, unlicensed assets, placeholder contact details, or unsupported claims remain.
- [ ] Apply database migrations only after confirming the correct project and reviewing the migration plan.
- [ ] Verify the production domain, canonical URLs, sitemap, robots, HTTPS, error pages, accessibility, and mobile layout.
- [ ] Confirm Vercel deployment success before saying a change is live.
- [ ] Remove draft/noindex status from policy pages only after operator identity, contact details, data flows, and legal review are complete.

## Current implementation notes

- Legal/policy pages are drafts and are noindex until reviewed.
- Community reporting is disabled by default through COMMUNITY_REPORTS_ENABLED.
- Passenger reports are intended to remain pending until human review; separate report hashes are pseudonymous technical identifiers, not verified people.
- The tracking page must not imply live data is available when no authorized feed is connected.
- PR #13 is a working branch. It must not be merged or described as production-ready until CI, migration review, legal review, and deployment are complete.
