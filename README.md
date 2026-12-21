# Shiva Science

Next.js App Router, React, TypeScript, CSS, and local PostgreSQL. The homepage uses the supplied images and works independently of the database.

## Run locally

```powershell
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run dev
```

Visit http://localhost:3000.

## Local PostgreSQL

With Docker Desktop installed and running:

```powershell
docker compose up -d
```

The database starts on localhost:5432 and automatically initializes the sixteen Kalas from `db/init.sql` on first creation. Local development credentials are in `.env.example`; replace them for any shared environment.

Alternatively, create a `chandra_kala` database in an existing PostgreSQL installation, update `DATABASE_URL` in `.env.local`, then initialize it:

```powershell
psql -U postgres -d chandra_kala -f db/init.sql
```

`GET /api/kalas` reads the seeded records from PostgreSQL in numeric order. It returns HTTP 503 with a setup message when PostgreSQL is unavailable. The homepage keeps its image catalog locally so the first screen does not depend on database availability.

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

The homepage contains only the Shiva Science hero, followed by empty space. The sixteen Devis orbit the Shivling in numeric order. Scroll over the scene, drag with a mouse or touch, use arrow keys, or use the previous/next controls to rotate the orbit. Tap a Devi to bring her to the front. Size, opacity, and layering change with depth so rear figures pass behind the Shivling. The kalash attaches to the top; a CSS crop hides the water in the original image and animated drops begin at its outlet. Reduced-motion preferences disable water animations and use immediate orbit updates.
