# Incident Management API

Express and Mongoose API for the incident management client.

## Run locally

Install dependencies with `npm install`, copy `.env.example` to `.env`, and set a private `JWT_SECRET`. Start MongoDB, then run `npm run dev` from this directory. The API listens on `PORT` (5000 by default).

## Routes

All routes are mounted under `/api`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | No | Create an account |
| POST | `/auth/login` | No | Sign in and receive a JWT |
| GET | `/incidents` | Yes | List incidents; supports `search`, `severity`, `status`, `category`, `page`, and `limit` |
| GET | `/incidents/stats` | Yes | Get dashboard counts |
| GET | `/incidents/:id` | Yes | Get an incident |
| POST | `/incidents` | Yes | Create an incident |
| PATCH | `/incidents/:id` | Yes | Update an incident |
| DELETE | `/incidents/:id` | Yes | Delete an incident created by the signed-in user |
| GET | `/health` | No | Check API health |

Send protected requests with `Authorization: Bearer <token>`. Any signed-in user can view and update incidents; only the creator can delete one.

Run the API tests with `npm test`.
