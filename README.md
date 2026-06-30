# Molecolar

Piattaforma snella di gestione progetti con rappresentazione **molecolare**: ogni
argomento è una molecola che fluttua in un universo 3D dark. Man mano che crei
argomenti, la struttura molecolare si disegna; cliccando su una molecola si apre
un pannello laterale dove scrivere note, caricare allegati e creare legami.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **react-three-fiber** + **drei** + **three** — scena 3D
- **Postgres 16** + **Prisma 6** — dati
- **Auth.js v5** (credentials + bcrypt) — multi-utente
- **Tailwind v4** + **zustand**

## Avvio rapido

Richiede **Node 22** (vedi `.nvmrc`: `nvm use`) e Docker.

```bash
nvm use                 # Node 22
npm install
npm run db:up           # Postgres in Docker su localhost:5433
cp .env.example .env    # poi imposta AUTH_SECRET: npx auth secret
npm run db:migrate      # applica lo schema
npm run dev             # http://localhost:3000
```

Apri `/register`, crea un account ed entra nell'universo.

## Modello dati

- **User** → possiede **Project** (universi)
- **Project** → contiene **Topic** (molecole, con posizione 3D e colore)
- **Bond** → legame molti-a-molti tra Topic (la struttura molecolare)
- **Attachment** → file allegati a un Topic (salvati in `public/uploads`)

## Note

- La porta host del DB è **5433** per non confliggere con un Postgres locale.
- `docker-compose.yml` è incluso ma richiede Compose v2; in alternativa usa `npm run db:up`.
- Gli allegati sono salvati su filesystem locale: per il deploy valutare uno storage esterno (S3/R2).
