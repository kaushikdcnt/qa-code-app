# Daynote

A React + TypeScript notes app backed by a local JSON file through `json-server`. Notes are stored in `db.json` on this computer.

## Run locally

Install dependencies, then start the frontend and JSON API together:

```sh
npm install
npm run dev:all
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). The API runs at `http://localhost:3001`. To run either process separately, use `npm run dev` and `npm run server` in two terminals.

## Build

```sh
npm run build
```

The API URL can be changed with `VITE_API_URL` (defaults to `http://localhost:3001`).
