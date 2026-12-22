# IncidentHub frontend

React and Vite frontend for the IncidentHub application.

## Local development

From this directory, run `npm install`, copy `.env.example` to `.env`, and set `VITE_API_URL` to the API base URL. The example uses `http://localhost:5000/api` for local development.

```sh
npm run dev
```

## Deploy to Vercel

Create a Vercel project connected to the repository and set its **Root Directory** to `client`. Vercel detects Vite; use `npm run build` as the build command and `dist` as the output directory if they are not detected automatically.

Set the `VITE_API_URL` environment variable for Production and Preview to the deployed backend URL ending in `/api`. This value is public and is compiled into the frontend bundle; do not put credentials in it. Redeploy after changing it.
