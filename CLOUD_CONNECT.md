# Cloud Connect Workspace

Cloud Connect source was located at `/Users/vlad/QCC` and established here as:

- `server/` from `/Users/vlad/QCC/qcc-backend`
- `client/` from `/Users/vlad/QCC/qcc-frontend`

Generated folders and local runtime output were intentionally not copied, including `node_modules`, `.git`, `build`, `logs`, and `reports`.

## Local Configuration

The server `.env` is based on `server/.env.example` and points at local Mongo:

```text
MONGO_URI="mongodb://127.0.0.1:27017"
MONGO_DB_NAME="qcc"
PORT=8082
```

## Start Commands

```bash
cd server
yarn install
yarn dev
```

```bash
cd client
yarn install
yarn start
```
