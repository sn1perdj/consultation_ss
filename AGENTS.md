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

### Core Theme Tokens (`src/app/globals.css`, `src/styles/design-system.css`)
- Heading font: `--font-heading: 'Bricolage Grotesque', 'DM Sans', Arial, sans-serif` (weights `400–700`)
- Body font: `--font-body: 'DM Sans', Arial, sans-serif` (weights `400–500`)
- **Primary Colour Palette (Default Website Theme)**:
  - **Warm Ivory** (Main website background): `--color-ivory: #F8F5EE`
  - **Deep Olive** (Primary buttons, links, active navigation): `--color-olive: #35452D` (hover `#283622`)
  - **Soft Sage** (Alternate section backgrounds): `--color-sage: #E7EBDD`
  - **Antique Gold** (Icons, decorative accents): `--color-gold: #B49A60`
  - **Charcoal** (Headings and primary text): `--color-text: #252820`
  - **Muted Grey** (Secondary text): `--color-text-muted: #64685F`
  - **White** (Cards, forms and popups): `--color-card: #FFFFFF`
  - **Soft Border** (Dividers and card borders): `--color-border: #DCDDD2`
- Compatibility aliases retained in `design-system.css`: `--color-beige` → `var(--color-sage)`, `--color-gold-btn` → `var(--color-olive)`, `--max-w-content: 1280px`.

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
