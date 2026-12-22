# Incident Management API

Express and Mongoose API for the incident management client.

## Run locally

Install dependencies with `npm install`, copy `.env.example` to `.env`, and set `MONGODB_URI` and a private `JWT_SECRET` of at least 32 characters. Set `CLIENT_URL` to the allowed frontend origin. Start MongoDB, then run `npm run dev` from this directory. The API listens on `PORT` (5000 by default).

## Deploy to Vercel

Create a separate Vercel project connected to the same repository as the frontend, with **Root Directory** set to `server`. Vercel detects the exported Express app in `src/server.js` (also exported from `src/app.js`) and serves it as a serverless function. `src/localServer.js` is used only by the local `dev` and `start` scripts; the deployed API does not depend on a persistent local server process. The API retains its `/api` route prefix. No build command or output directory is needed.

Add these environment variables in the Vercel project settings for each environment you deploy:

- `MONGODB_URI`: the MongoDB Atlas connection URI.
- `JWT_SECRET`: a private random secret of at least 32 characters.
- `CLIENT_URL`: the exact deployed frontend origin (scheme and hostname only). Multiple comma-separated origins are accepted when preview deployments need access.

Do not commit `.env`; only `.env.example` belongs in the repository. `PORT` is used by the local server script; the serverless deployment does not need a persistent listener or a configured port.

## Routes

All routes are mounted under `/api`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | No | Confirm the API is running |
| POST | `/auth/register` | No | Create an account |
| POST | `/auth/login` | No | Sign in and receive a JWT |
| GET | `/incidents` | Yes | List incidents and dashboard counts; supports `severity`, `status`, `category`, `page`, and `limit` |
| POST | `/incidents` | Yes | Create an incident |
| PATCH | `/incidents/:id` | Yes | Update an incident |
| DELETE | `/incidents/:id` | Yes | Delete an incident created by the signed-in user |
| GET | `/health` | No | Check API health |

Send protected requests with `Authorization: Bearer <token>`. Any signed-in user can view and update incidents; only the creator can delete one.

Run the API tests with `npm test`.
