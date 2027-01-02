<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Design & Layout Conventions

### Mobile Typography & Spacing (Reference: Journey Section)
The Hero section (`src/styles/hero.css`) `h1` is intentionally distinct and larger — do **not** copy Hero sizing onto content sections. All content sections below the Hero must follow the mobile (`<= 767px` and `<= 374px`) scale defined in `src/styles/journey.css`:

- **Section padding**: `30px 16px 36px` (`26px 12px 32px` at `<= 374px`)
- **Section header bottom margin**: `14px`
- **Ornament**: `gap: 8px`, `margin-bottom: 6px`, side lines `width: 30px`, lotus SVG `28×17px`
- **Section heading (`h2`)**: `clamp(21px, 5.6vw, 24px)`, `line-height: 1.16` (`20px` at `<= 374px`)
- **Section subtext**: Journey hides `.journey-subtitle` on mobile; keep mobile headers compact (if a short tagline is kept below `h2`, keep it subtle, e.g. `13px`)
- **Card title**: `16.5px`, `line-height: 1.18`
- **Card CTA button**: `11.5px`, `padding: 8px 15px` (horizontal padding may narrow slightly inside slim stacked cards)

### Core Theme Tokens (`src/app/globals.css`, `src/styles/hero.css`, `src/styles/journey.css`, `src/styles/kundalini.css`, `src/styles/header.css`)
- Heading font: `--font-heading: 'Bricolage Grotesque', 'DM Sans', Arial, sans-serif` (weights `400–700`)
- Body font: `--font-body: 'DM Sans', Arial, sans-serif` (weights `400–500`)
- **Primary Colour Palette (Homepage Theme — Sandalwood Cream & Burnished Gold)**:
  - **Sandalwood Cream** (Main section backgrounds & subtle vertical gradients): `#F3E8D9` → `#F6EDE1` → `#F4E9DB` → `#F1E5D5` (alternate light wash: `#F8F0E4` → `#FDF8F2` → `#F6EBDD`)
  - **Luminous Card Surface** (Frosted glass cards, forms & popups): `linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(252, 247, 239, 0.82) 100%)` with `backdrop-filter: blur(10px)`
  - **Burnished Gold Button Gradient** (Primary CTAs & active nav pills): `linear-gradient(135deg, #A87523 0%, #CF9E42 46%, #B27F2A 100%)` with `#FFFDF8` text and `border: 1px solid rgba(255, 238, 194, 0.55)`
  - **Antique / Burnished Gold** (Ornaments, icons, borders, active accents): `#B58835` / `#B49A60` (light `#D7B670`, deep text `#7E5415` / `#9A6A1D`)
  - **Deep Espresso** (Headings and primary text): `#2C1C0F` / `#392519` (eyebrow dark brown `#4F361B`)
  - **Warm Sandalwood Grey** (Body and secondary text): `#3E2E1F` / `#68594A`
  - **Soft Gold Border** (Card outlines, dividers & pill buttons): `rgba(181, 136, 53, 0.36–0.48)` (hover `rgba(181, 136, 53, 0.58)`)
  - **Warm Ambient Shadow**: `0 12px 34px rgba(102, 72, 24, 0.075), 0 2px 6px rgba(102, 72, 24, 0.04)`
- **Homepage Visual Design Language**:
  - Frosted luminous cards with generous rounded corners (`22px–26px` desktop, `16px–18px` mobile) and `inset 0 1px 0 rgba(255, 255, 255, 0.85)`.
  - Centered lotus line-art ornaments flanked by tapering gold gradient lines (`#D7B670` / `rgba(181, 136, 53, 0.72)`).
  - Soft misty radial white highlights and faint decorative corner lotus watermarks on cream section washes.
  - Pill-shaped (`999px`) secondary/navigation buttons (`rgba(255, 253, 249, 0.92)` with gold border and `#7E5415` text).
  - Subheadings/leads may use italic `Bricolage Grotesque` for a calm editorial feel matching `.journey-subtitle`.

### Global Design System (`src/styles/design-system.css`)
Always use global CSS custom properties and reusable `.ds-*` classes instead of hardcoding font sizes, container widths, or arbitrary spacing:
- **Fluid Typography (`clamp()`)**:
  - `--type-display`: `40px → 56px → 72px` (`line-height: 1.1`, `letter-spacing: -0.025em`)
  - `--type-h1`: `36px → 48px → 56px` (`weight: 500`, `line-height: 1.15`, `letter-spacing: -0.02em`)
  - `--type-h2`: `28px → 36px → 44px` (`weight: 500`, `line-height: 1.2`, `letter-spacing: -0.015em`)
  - `--type-h3`: `24px → 28px → 32px` (`weight: 500–600`, `line-height: 1.25`)
  - `--type-h4`: `20px → 22px → 24px` (`weight: 600`, `line-height: 1.3`)
  - `--type-h5`: `16px → 18px → 20px` (`weight: 600`, `line-height: 1.4`)
  - `--type-body-lg`: `16px → 17px → 18px` (`line-height: 1.65`)
  - `--type-body`: `16px` (`line-height: 1.6`; form inputs must stay `>= 16px` on mobile)
  - `--type-supporting`: `14px`, `--type-caption`: `12px`, `--type-eyebrow`: `11px → 12px` (`weight: 600`, `letter-spacing: 0.12em`, uppercase)
  - One semantic `<h1>` per page.
- **Global Widths**: `--width-full: 100%`, `--width-wide: 1440px`, `--width-standard: 1280px`, `--width-compact: 960px`, `--width-reading: 720px`, `--width-section-head: 800px`, `--width-desc: 600px`, `--width-modal: 680px`, `--width-modal-sm: 480px`.
- **Responsive Grid**: Desktop (`>= 1024px`) `12` cols / `48px` padding; Tablet (`768px–1023px`) `8` cols / `32px` padding; Mobile (`< 768px`) `4` cols / `16px` padding; gap `24px` (`16px` mobile).
- **8-Point Spacing**: Only use `4, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96px` (`--space-*`). Section vertical padding: `80px` desktop / `64px` tablet / `40px` mobile.
- **Components**: `--control-height: 48px`, `--touch-target-min: 44px`, `--radius-card: 16px` (`12px` mobile), `--radius-btn: 8px`, `--radius-input: 8px`, `--radius-modal: 24px` (`16px` mobile).
- **Reusable Classes**: `.ds-container`, `.ds-container--wide`, `.ds-container--compact`, `.ds-container--reading`, `.ds-section`, `.ds-section-head`, `.ds-display`, `.ds-h1`–`.ds-h5`, `.ds-eyebrow`, `.ds-body-lg`, `.ds-body`, `.ds-supporting`, `.ds-caption`, `.ds-grid`, `.ds-btn`, `.ds-card`, `.ds-input`, `.ds-modal`, `.ds-modal--sm`.

### Scoped Edit Rules
- Always keep edits strictly scoped to the requested section and breakpoint.
- When working on mobile (`<= 767px`), do **not** alter desktop (`> 1240px`), tablet (`768px–1240px`), or other sections unless explicitly asked.

### Kundalini Mobile Layout Notes (`src/components/kundalini-section.tsx`, `src/styles/kundalini.css`)
- Mobile (`<= 767px`) displays `.kundalini-mobile-deck` (vertical stacked/fanned cards matching the desktop accordion) and hides `.kundalini-mobile-card` and `.kundalini-mobile-tabs` (both preserved for tablet `768px–1240px`).
- Inside `.kundalini-mcard-expanded`, `.kundalini-mcard-media` uses `flex: 1 1 auto` and `.kundalini-mcard-body` uses `flex: 0 0 auto` so artwork fills leftover vertical space with no empty gap between bullets/CTA or below the CTA.
- Horizontal swipe moves directly toward the swiped side (swipe left → previous/left card, swipe right → next/right card) and triggers the pop animation on hover, swipe, or tap.
- `.kundalini-phases` (`Activate · Align · Achieve`) mirrors desktop's compact 3-column curved golden bracket layout directly on the cream background (no boxed cards).

### Verification
- Run `npm run typecheck` and `npm run lint` after edits.
- Check `git status -s` to confirm only intended files were modified.
