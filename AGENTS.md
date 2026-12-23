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

### Core Theme Tokens (`src/app/globals.css`)
- Heading font: `--font-heading: 'Playfair Display', Georgia, serif`
- Body font: `'DM Sans', Arial, sans-serif`
- Palette: `--gold: #b58835`, `--gold-light: #d7b670`, `--text: #221a12`, `--text-muted: #4b3f31`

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
