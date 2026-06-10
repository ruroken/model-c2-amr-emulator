## Start Dev server
- npm install
- create **.env.local** file with environment variables what would overwrite values from **.env** file
- ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET can be generated with npm run gen_secret
- SMTP config
SMTP_HOST=
SMTP_PORT=25
SMTP_AUTHUSER=
SMTP_PASSWORD=
SMTP_SENDER=

## Notes
#### All new fields need to be added with migrations<br/>(Forbidden to add new fields to seed file)

## Migrations
- migrate-mongo create [name]

## Start project in development mode
- npm run dev

## Run db console
- npm run dbconsole

## Seed initial data
- npm run seed

## Run migrations
- npm run migrate:up

## Seed initial and dashboard data
- npm run seed_dash
