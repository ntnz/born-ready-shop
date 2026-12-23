# Born Ready Shop

Little merch store for bands, photographers, whoever. Artists sign up, put their stuff up, and buyers order it. No payment processing.

## Setup

    npm install
    cp .env.example .env
    npm run db:push
    npm run dev

## Running it for real

    npm run build
    npm start

The db and photos go in `./data` by default (see .env).

After changing `db/schema.ts` run `npm run db:generate` (and `npm run db:push` for your local db).

To add an admin (or change an admin's password):

    node scripts/add-admin.mjs
