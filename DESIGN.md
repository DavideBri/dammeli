---
name: dammeli
description: One link with every way you accept money. Warm paper, warm ink, one red that does not shout.
colors:
  rosso: "#C44628"
  rosso-deep: "#B33A22"
  rosso-bright: "#E2694B"
  rosso-wash: "#F7DDD4"
  oliva: "#4A6B3E"
  oliva-wash: "#DFE9DA"
  senape: "#C08A24"
  senape-wash: "#F6E6C6"
  paper-card: "#FFFDF8"
  paper-page: "#F7F2E9"
  paper-sunken: "#EFE8DB"
  paper-stone: "#E3DACA"
  ink: "#1A1714"
  ink-body: "#2E2925"
  ink-muted: "#5B534A"
  ink-faint: "#6E655A"
  border-hairline: "#DCD2C0"
  border-card: "#D3C7B3"
  night-page: "#121110"
  night-card: "#2E2B27"
  night-raised: "#3D3934"
  night-field: "#1A1816"
  night-sunken: "#0C0B0A"
  night-text: "#ECE5DB"
  night-text-muted: "#B0A79B"
  night-border-card: "#57514A"
  night-border-hairline: "#4A453F"
  night-ink-line: "#C9C1B5"
  night-key-side: "#5E5850"
  night-accent-hover: "#F08863"
  night-ok: "#8FB47F"
  tile-paypal: "#BFD8F0"
  tile-paypal-mark: "#00307F"
  tile-revolut-night: "#5A554F"
  tile-paypal-night: "#2C6AA0"
  tile-iban-night: "#3D7550"
  tile-crypto-night: "#4C4843"
typography:
  display:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "clamp(34px, 9vw, 44px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.028em"
  headline:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.018em"
  title:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.018em"
  body:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "-0.005em"
  body-small:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  micro:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
  data:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "20px"
  s-6: "24px"
  s-8: "32px"
  s-10: "40px"
  s-12: "48px"
  s-16: "64px"
  gutter: "20px"
  field-h: "52px"
  tap-min: "48px"
  page-max: "480px"
components:
  button-primary:
    backgroundColor: "{colors.rosso}"
    textColor: "{colors.paper-card}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.rosso-deep}"
  button-secondary:
    backgroundColor: "{colors.paper-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "52px"
  button-secondary-hover:
    backgroundColor: "{colors.rosso-wash}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "38px"
  button-ghost-hover:
    backgroundColor: "{colors.paper-sunken}"
  input-field:
    backgroundColor: "{colors.paper-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "52px"
  card-default:
    backgroundColor: "{colors.paper-card}"
    rounded: "{rounded.lg}"
    padding: "20px"
  card-sunken:
    backgroundColor: "{colors.paper-sunken}"
    rounded: "{rounded.md}"
    padding: "20px"
  pay-row:
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
    height: "78px"
  method-tile:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    size: "48px"
  badge-ok:
    backgroundColor: "{colors.oliva-wash}"
    textColor: "{colors.oliva}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  top-bar:
    backgroundColor: "{colors.paper-page}"
    textColor: "{colors.ink}"
    height: "58px"
    padding: "0 20px"
---

# Design System: dammeli

## Overview

**Creative North Star: "Warm Paper, Pressed Ink"**

dammeli looks like something printed and handed across a table: a cream paper ground, warm brown-black ink, and one terracotta red used sparingly. The cream is a brand trait, not a default background; a cold white or a neutral gray ground is a different product. Ink lines are strong (2px) and type is a heavy, tightly tracked system sans, so every screen reads like a clear slip of instructions rather than an app chrome.

Depth is print, not light. Things a finger presses carry a hard offset shadow with zero blur and sink into it when pressed; everything that only holds content stays flat behind a warm border. Each payment method owns a tint, and that tint follows the method from the editor tile to the payer's card head and one-tap row, so the payer recognises a method by color before reading its name.

The layout is a single phone column (480px max, 20px gutters) centered on larger screens. Dark mode is mandatory and is not an inversion: it is layered warm graphite (almost no colour cast) with its own solid method tints and a brighter, coral accent. Zero external resources: system font stacks only, no remote fonts, no CDN assets, and every per-instance choice is a class (strict CSP, no inline styles).

**Key Characteristics:**
- Cream paper ground and warm ink in light; layered warm graphite in dark: page < card < raised keys, fields as darker wells, light warm grey strokes.
- Hard offset shadows, zero blur, only on pressable elements; pressed means translating into the shadow.
- Per-method tints identify Satispay, Revolut, PayPal, IBAN and other methods on every surface.
- One red action per screen; success is olive green.
- Sentence-case sans for every label; mono only for data the payer must check character by character.

## Colors

A warm, low-chroma paper-and-ink palette with one terracotta accent, one olive success color, one mustard warning, and a set of method tints.

### Primary
- **Terracotta Rosso** (rosso): the single action color. Primary buttons, the "Fanne una tua" CTA on the payer page, the focus ring, the preferred-method star and ring, the padlock in the loader. In dark mode the accent shifts to Coral Rosso (rosso-bright) with dark ink on it.
- **Deep Rosso** (rosso-deep): primary hover in light, accent text (`--text-accent`), field errors.
- **Coral Rosso** (rosso-bright): the dark-mode accent and the Satispay tile in both themes.
- **Rosso Wash** (rosso-wash): secondary-button hover, active star toggle, text selection in light.

### Secondary
- **Olive** (oliva): success only. The "Pronta" badge on the created screen, field confirmations, the tile check dot. Dark mode uses Sage (night-ok).
- **Olive Wash** (oliva-wash): success badge and paste-confirm background; also the IBAN tile tint in light.

### Tertiary
- **Mustard** (senape): warning icons (missing account holder nudge). Never a fill for actions.
- **Mustard Wash** (senape-wash): warning background.

### Neutral
- **Card Paper** (paper-card): cards, fields, popover, secondary buttons in light; the inverse text on red.
- **Page Cream** (paper-page): the page ground, top bar and sticky footer bar.
- **Sunken Paper** (paper-sunken): sunken cards, ghost hover, the "+" tile, quick-facts panel; the "other methods" tile tint.
- **Stone Paper** (paper-stone): the Revolut tile tint in light.
- **Ink** (ink): strong text, every 2px ink line, every hard shadow in light.
- **Body Ink / Muted Ink / Faint Ink** (ink-body, ink-muted, ink-faint): body text, secondary text, hints and placeholders. Faint Ink was darkened to keep 4.5:1.
- **Hairline / Card Border** (border-hairline, border-card): dividers and dashed separators; the warm 1.5px border of flat cards.
- **Night set** (night-page, night-card, night-sunken, night-text, night-text-muted, night-border-card, night-border-hairline, night-ink-line): the dark theme. The page is deeper than the cards and the cards deeper than raised keys, so things lift by tone; fields are darker wells inside cards; pressable strokes are light warm grey (#C9C1B5), lighter than the cards but not near-white.

### Method Tints
Satispay: Coral Rosso in both themes, always with dark ink on it. Revolut: Stone Paper / tile-revolut-night. PayPal: Sky (tile-paypal, navy mark tile-paypal-mark) / tile-paypal-night, a mid blue; PayPal rows mix 45% of the tint in light so the blue reads on cream. IBAN: Olive Wash / tile-iban-night. Other methods (crypto, custom): Sunken Paper / tile-crypto-night. Marks on tiles are Ink in light and warm off-white in dark, except Satispay.

### Named Rules
**The One Red Rule.** One red action per screen. On the payer page that action is "Fanne una tua", and it stays red and prominent; nothing else on that page is a red fill.

**The Red Underline Rule.** Brand red decorates links by underline, not by text color: the editor headline's "un link" is ink with a 4px red underline.

**The Method Color Rule.** A method's tint is its identity. The same tint appears on its editor tile, its payer card head (45% mixed into the card in light, 100% in dark) and its one-tap row (30% light, 34% dark). Never tint a method with another method's color or with the accent.

**The Warm Ground Rule.** The ground is cream in light and warm graphite in dark (red minus blue channel at most 8, so it never reads brown). No pure white, no pure black.

**The No Mud Rule.** In dark, never mix a warm tint into a dark neutral: it comes out brown. Method heads and one-tap rows use the tint solid (--tint-head and --tint-row at 100%), with text in the tint's own ink (--tint-ink) and secondary text as that ink at 80%, never a grey. Soft tokens (ok, warn, preferred pill) become outlines in dark instead of muddy fills.

**The Dark Key Rule.** In dark the press shadow is a lighter key side (#5E5850) instead of black, which vanishes on the graphite. Selected ring and preferred mark are off-white in dark, because Satispay's tile shares the accent's coral. Known exception: on the dark payer page the Satispay head and the "Fanne una tua" button share that coral; the button stays filled because it must stay prominent.

## Typography

**Display Font:** system UI sans (ui-sans-serif, -apple-system, BlinkMacSystemFont, system-ui, sans-serif)
**Body Font:** the same system UI sans
**Label/Mono Font:** system mono (ui-monospace, SFMono-Regular, Menlo, Consolas, monospace), for data only

**Character:** One heavy, tightly tracked system sans does everything, which keeps the site resource-free and native on every phone. No self-hosted face is chosen yet; that is an open decision, and any future face must ship from the same origin.

### Hierarchy
- **Display** (700, clamp(34px, 9vw, 44px), 1.05, -0.028em): the editor headline. The payer page title uses 32px at the same weight.
- **Headline** (600, 26px, 1.15): the created screen title, h2.
- **Title** (600, 19px, 1.15): section headings ("how you want to get paid"), top-bar titles (700).
- **Body** (400, 17px, 1.45): running text and inputs; reading width about 34 to 36ch.
- **Label** (700, 15px, -0.01em): field labels, sentence case. Pay-row method names run at 20px/700.
- **Micro** (500, 13px, 1.3): hints, tile names, badges, footnotes.
- **Data** (mono, 13 to 15px): IBAN in groups of four, handles, crypto addresses, the link itself, last digits in paste confirmations.

### Named Rules
**The Data-Only Mono Rule.** Mono marks values the payer copies or checks, never labels. Labels are sentence-case sans; no uppercase, letter-spaced "receipt" labels.

**The No Kicker Rule.** Nothing sits above a heading. Supporting lines go under the title (the payer subtitle sits beneath the page title).

## Layout

A single mobile-first column, max 480px, centered on desktop, with 20px side gutters. Screens are a top bar (58px, page-colored, hairline bottom border), a body stacked with 16 to 20px gaps, and, on the editor, a sticky bottom bar holding the one primary action. Spacing follows a 4px base scale (4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Inputs and primary targets are at least 52px tall; every tap target is at least 44px, with invisible hit-area extensions where the visual is smaller. The editor method grid auto-fills 68px columns with a 12px gap. The payer page stacks method rows and cards at 12px, with a footer pushed to the bottom by auto margin and separated by a hairline. The only breakpoint is a narrow-phone adjustment at 380px.

## Elevation & Depth

The system is flat with one exception: a hard, unblurred offset shadow in ink (pure black in dark) marks what can be pressed. Cards, fields, the popover and the QR card stay flat; tone and borders separate them. In dark mode cards sit lighter than the page, so tone carries the layering.

### Shadow Vocabulary
- **Press small** (`box-shadow: 2px 2px 0 var(--ink-shadow)`): buttons, outline icon buttons (copy), small method tiles.
- **Press row** (`box-shadow: 3px 3px 0 var(--ink-shadow)`): one-tap payer rows, saved page rows and editor method tiles.
- **Pressed** (`box-shadow: 1px 1px 0 var(--ink-shadow)` plus `transform: translate(1px to 3px)`): the active or selected state, the element sliding into its own shadow.
- **Preferred** (`box-shadow: 3px 3px 0 var(--accent)`): the starred method's tile in the editor, shadow in accent instead of ink.

### Named Rules
**The Press-Only Shadow Rule.** A hard shadow means "a finger presses this". Tiles, buttons, one-tap rows, copy icon buttons and the "Fanne una tua" CTA get one; cards, fields, the popover and the QR card never do.

**The Sink-In Rule.** Pressed and selected never glow or lift: the element translates toward its shadow and the shadow shrinks.

## Shapes

Gently rounded, never pill-shaped for actions. Controls and tiles use 10px corners (editor tiles 12px), sunken panels 14px, flat cards, payer rows and the popover 20px. Pills (999px) are reserved for badges and the star toggle. Lines are confident: 2px ink on buttons, tiles, fields, rows and the popover; 1.5px warm border on flat cards; dashed hairlines for temporary or secondary things (sunken panels, neutral notices, the "+" tile, the copy fallback slip, list dividers).

## Components

### Buttons
- **Shape:** gently rounded (10px), 2px ink border.
- **Primary:** Terracotta Rosso fill, paper text (dark ink in dark mode), bold 18px at 56px tall (large) or 17px at 52px (medium); hard 2px shadow. Hover deepens to Deep Rosso.
- **Secondary:** card paper fill, ink text, same border and shadow; hover washes to Rosso Wash.
- **Ghost:** transparent, no border, no shadow; hover to sunken paper. Used for tertiary actions and cancel.
- **Danger:** transparent with red text, ink border and shadow; delete confirmations only.
- **Pressed:** translate 1px into a 1px shadow. Disabled: 40% opacity.
- **Motion:** 90ms cubic-bezier(0.22, 0.61, 0.36, 1) on background, shadow, transform.

### Chips
- **Badge:** pill, 13px bold. Ok (olive wash, "Pronta"), neutral (card with hairline), preferred (card with hairline, accent star).
- **Star toggle:** quiet hairline pill with a faint star; active turns accent on Rosso Wash.
- **Suggestion chip:** small dashed sunken chip in mono, accent text.

### Cards / Containers
- **Corner Style:** 20px for default cards, 14px for sunken.
- **Background:** card paper (night-card in dark); sunken paper for secondary panels.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1.5px warm card border; sunken panels use a 1px dashed hairline.
- **Internal Padding:** 20px; payer detail cards 16px per row with hairline separators.

### Inputs / Fields
- **Style:** card paper, 2px ink line, 10px corners, 52px tall, 17px body text; mono variant for IBAN and handles.
- **Focus:** a 3px accent ring at 32% (`--focus-ring`), no shadow.
- **Error / Hint:** red border and a red micro line with icon; missing-holder is a muted nudge with a mustard icon. Hints sit behind a 44px "?" toggle.
- **Confirmation:** olive micro line or paste-confirm chip showing the last characters in mono.

### Navigation
- **Top bar:** page-colored, 58px, hairline bottom. Left: wordmark (20px bold, -0.045em, red dot) as home link, or a back button and title. Right: words before glyphs. A ghost "Le tue pagine" button with an ink count pill (only when pages exist), the theme toggle, a ghost "Modifica" button with pencil (the same one on a page's share view and on the payer view of one's own page, before "Fanne una tua"), or, on the payer page, the small red "Fanne una tua" button with a slow shine sweep.
- **Footer links:** plain ink words, semibold, no underline at rest, underline on hover.

### Method Tile (signature)
A tinted rounded square with a 2px ink border carrying the method's real mark (Satispay, Revolut, PayPal recolored to currentColor; hand-drawn IBAN and other marks). Sizes 20, 32, 48, 56/60px. In the editor it is the main pressable element: 60px, 3px shadow, an olive check dot when filled, an accent outline ring 3px out when selected, accent shadow when preferred, a dashed sunken "+" tile at the end.

### Editor Popover (signature)
The selected tile opens a flat card-paper panel (2px ink border, 20px corners) below the grid, with a rotated-square arrow that always points at the selected tile.

### Pay Row and Detail Card (signature)
The payer's one-tap row: full width, at least 78px, the method tint mixed into the card, 2px ink border, 20px corners, 3px hard shadow; tile, 20px bold name, mono note that wraps, and an ink action word with icon on the right. Pressing slides it 3px into its shadow. Methods with several values (IBAN) become a flat detail card whose head carries the method tint and whose rows hold mono values with outline copy buttons.

### Saved Page Row
A saved page is one pressable card (card paper, 2px ink border, 20px corners, Press row shadow): bold name, then tiny method marks and "Modificata {quando}" in muted micro text (untitled pages and pages sharing a name add the time), a chevron, and a quick copy behind a hairline on the right. A page that no longer exists says "Non esiste più" in ink under its name, its name goes muted and its copy becomes an alert glyph that opens the page's gone view: a dead link is never copied. The whole card opens the page's share view; it never links to the edit URL. The home stays the new-page form; saved pages are reached only through the top-bar button. Delete and the edit link sit folded under "Link di modifica ed eliminazione" at the bottom of the share view, the delete trigger in ink with red only on its confirm, whose question says the sent link stops working.

Edit mode has a back arrow and the title "Modifica"; the arrow (and the phone's Back) returns to where editing started: the share view, the list or the payer view. Below 380px the edit bar keeps only arrow and title, and the creator's own payer view drops the wordmark rather than the word "Modifica". An action inside a notice is an underlined ink word under the notice's text, never a separate button beside it.

### Desk Sides (wide screens)
From 1100px up the editor's empty sides hold two flat, unpressable things (no hard shadow): on the left the three steps as slightly tilted paper notes (card paper, 1.5px warm border, 20px corners, ink number disc; step 3, the outcome, takes the accent on its disc and border); on the right "Così la vede chi paga" above a phone with a quiet bezel (sunken surface, 1.5px warm card border, no ink outline), showing the payer page at 70%, rendered by the payer page's own code from the form's current contents. With no methods yet the phone shows dashed ghost rows, never placeholder copy. Bottom left, a lock and "Niente account. Niente email." with one line on encryption and a link to Privacy: only promises the product keeps (it never says "no data collected": the server stores the encrypted page). The preview is inert and hidden from assistive tech.

## Do's and Don'ts

### Do:
- **Do** keep the cream paper ground (#F7F2E9) in light and the graphite ground (#121110) with lighter cards (#2E2B27), raised keys (#3D3934) and card borders (#57514A) in dark.
- **Do** give a hard, zero-blur offset shadow to every element a finger presses, and translate it into the shadow on press or selection.
- **Do** carry a method's tint to every surface where that method appears, through the per-method tint classes.
- **Do** keep Satispay's mark in dark ink on its coral in both themes.
- **Do** keep exactly one red action per screen, and keep "Fanne una tua" red and prominent on the payer page.
- **Do** use olive green for success states such as the "Pronta" badge.
- **Do** keep the editor popover's arrow pointing at the selected tile.
- **Do** express every per-instance visual choice as a class from a fixed set; ship only system fonts and same-origin assets.

### Don't:
- **Don't** put a shadow on cards, fields, the popover or the QR card; they are flat with a warm border.
- **Don't** use uppercase, letter-spaced mono "receipt" labels; labels are sentence-case sans and mono is for data only.
- **Don't** place a kicker or eyebrow above a heading.
- **Don't** underline footer links at rest or color them red.
- **Don't** use inline `style=""`, script-set `element.style`, remote fonts, CDNs or third-party widgets.
- **Don't** use pure white grounds, pure black text, cool grays or blurred drop shadows.
