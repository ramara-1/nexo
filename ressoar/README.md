# Ressoar Body Splash

Painel da loja + loja online (pt-BR) com dados duráveis em Postgres (PGlite no desenvolvimento local).

## Desenvolvimento

```bash
cd ressoar
env -u DATABASE_URL npm run dev
```

Abra `http://localhost:3456`. No topo:

- **Loja Online** — catálogo, sacola e checkout (WhatsApp) — público
- **Painel da Loja** — agenda, vendas, catálogo, caixa, configurações — exige senha (padrão inicial: `ressoar`; troque em Configurações)

APIs sensíveis (`/api/state`, products/sales/caixa/config) exigem cookie de sessão do painel. Catálogo, config pública e `POST /api/orders` ficam abertos para a loja online.

## Stack

- Next.js App Router + API routes
- `pg` + `@electric-sql/pglite` (`src/lib/db.ts`)
- Migrations em `migrations/` (aplicadas no `npm run build` quando `DATABASE_URL` existe)
- UI do protótipo em `public/app.html` (servida em `/`)

## Publish

Pasta publicada: `ressoar` (`cursor-app.json` declara Postgres).
