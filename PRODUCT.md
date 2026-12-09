# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: people getting paid back by friends.** Private individuals, Italy-first, splitting a dinner, a trip, a shared gift. They create the page on a phone, in under 20 seconds, and send one link to a person or a group chat.
- **Also: small sellers and freelancers** taking occasional payments from clients or buyers (tutoring, market stalls, second-hand sales). Same flow, same page, no business features.
- **Payers** are the second audience on every page: whoever opens the link. They did not choose dammeli, may be non-technical, and only want to find a method they already have and pay.

## Product Purpose

One link that holds every way a person accepts money (Satispay, Revolut, PayPal, bank transfer, others), so they send it once and the payer picks what works for them. It replaces IBAN screenshots, "which app do you have?" back-and-forth, and stale payment links.

Success: a creator goes from opening damme.li to a shared link in under 20 seconds on a phone; a payer goes from opening the link to paying in their own app without confusion or a wrong transfer.

## Positioning

Convenience first: "send one link, get paid any way you like" is what wins users. Privacy is the supporting trust argument and the part no neighbor can truthfully copy: the page is encrypted in the creator's browser, the key lives only in the link, and the server stores an unreadable blob with no account, no email, no tracking.

Privacy leads the messaging less, but it is never traded away: the constraints in `PLAN.md` section 2 (L1, C1 to C4, V1, P1) stay non-negotiable.

## Operating Context

- Creation happens on a phone, usually right after the shared expense, often mid-conversation in a chat app. The home page is already the editor: no landing page, no sign-up, no "get started".
- Sharing happens through WhatsApp, a copied link, or a QR code shown in person.
- Payers open the link inside a chat app's in-app browser or a mobile browser, then hand off to their payment app (deep link, copy IBAN, save a contact for Satispay).
- Return visits rely on the edit link saved in `localStorage` ("Your pages"). Device change or data wipe means the page is gone; this is stated plainly, not hidden.

## Capabilities and Constraints

- Two links per page: a read-only link to share, an edit link to keep. Link format and cryptography are specified in `PLAN.md` sections 3 and 4.
- Methods: four main cards (Satispay, Revolut, PayPal, IBAN) plus up to 5 free-form "other methods" with a user-typed label. Excluded: Venmo, Cash App, Zelle. Order is user-controlled by drag; one method can be starred as preferred.
- Every method card gives operational instructions with real button names, tolerates messy pastes, handles "I don't have one", and confirms entry visually (icon plus last characters).
- IBAN holder label is "account holder, exactly as it appears at your bank" because of SEPA Verification of Payee.
- Contact-based methods (Satispay) ask for name plus phone and give the payer "Save contact" (.vcf) and, on iOS only, "Open".
- Technical constraints that shape every surface: Astro static output, strict CSP with no `unsafe-inline`, no inline `style=""` and no script-set `element.style.*`, no islands, zero external resources (no CDN, remote fonts, third-party widgets), QR generated locally.
- Languages: Italian, English, Spanish, auto-detected from the browser with no manual switch. Theme follows `prefers-color-scheme` with a per-device override; dark mode is mandatory.
- Status: 0.9 private beta, no real users beyond the team yet.
- Open, not decided: public handle mode (`name@damme.li`), anti-impersonation for it, reproducible frontend build, backup retention.

## Brand Commitments

- Name: dammeli, domain damme.li. Original product mark (`logoMarkSvg`) and wordmark (`public/wordmark.png`).
- Real brand marks for Satispay, Revolut and PayPal, recolored to `currentColor`, for instant recognition; IBAN and "other methods" keep hand-drawn marks.
- Voice: plain, honest, practical. States costs openly (no recovery, iOS-only "Open"), never claims a capability it does not have.
- Open source under AGPL-3.0; `public/crypto.js` is served byte-identical to the repo with its SHA-256 in the README.

## Evidence on Hand

- Live site at damme.li; pages: editor (`src/pages/index.astro`), How it works, Privacy.
- `/stats` page count, used as a quiet trust signal on the Privacy page.
- OG image and wordmark sources in `tools/`.
- No testimonials, customer logos, usage numbers beyond `/stats`, press, or security audit exist. Do not fabricate them.

## Product Principles

1. **One link, zero friction.** Every screen before the editor costs half the users; every step after "Create" must earn its place.
2. **Never lose a payer.** The payer did not choose dammeli; the page must work for someone who has never heard of it, on whatever app they have.
3. **Privacy is structural, not a feature.** It is enforced by the architecture and constraints, so convenience never requires weakening it.
4. **Honest about costs.** No account means no recovery; say so plainly instead of adding warnings or fake safety nets.
5. **A link is forever.** Anything shipped must keep old links opening.

## Accessibility & Inclusion

- Target: WCAG 2.2 AA on every surface.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`; both themes must meet contrast.
- Payers may be non-technical: plain language and comfortable touch targets matter on the read-only page in particular.
- Trilingual (IT/EN/ES); copy must hold up in all three.
