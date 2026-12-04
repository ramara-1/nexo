# Ressoar Body Splash

Painel da loja + loja online (pt-BR) com dados duráveis em Postgres (PGlite no desenvolvimento local).

## Desenvolvimento

```bash
cd ressoar
env -u DATABASE_URL npm run dev
```

Abra `http://localhost:3456`. No topo:

- **Painel da Loja** — agenda, vendas, catálogo, caixa, configurações
- **Loja Online** — catálogo, sacola e checkout (WhatsApp)

## Stack

- Next.js App Router + API routes
- `pg` + `@electric-sql/pglite` (`src/lib/db.ts`)
- Migrations em `migrations/` (aplicadas no `npm run build` quando `DATABASE_URL` existe)
- UI do protótipo em `public/app.html` (servida em `/`)

## Publish

Pasta publicada: `ressoar` (`cursor-app.json` declara Postgres).
