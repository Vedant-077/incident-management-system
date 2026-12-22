# Pulsedesk Incident Management

A MERN incident management app with a React and Vite client, an Express API, MongoDB storage, and JWT authentication.

## Features

- Register and sign in with JWT sessions
- Create, view, and update incidents
- Filter incidents by status, severity, and category; search visible incidents by title, details, or assignee
- Track incident status changes with an actor and timestamp
- Allow signed-in users to update incidents while restricting deletion to the creator
- View paginated incident lists and dashboard counts

## Requirements

- Node.js and npm
- MongoDB, local or hosted

## Vercel deployment

Deploy this repository as two Vercel projects. Set the frontend project root directory to `client` and the backend project root directory to `server`. The client uses `VITE_API_URL` for the deployed API base URL ending in `/api`. Configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` in the backend project's Vercel environment settings. See [client deployment notes](client/README.md) and [server deployment notes](server/README.md) for details. Never commit `.env` files or real credentials.

## Setup

Install dependencies in both app folders:

```sh
cd server
npm install
cd ../client
npm install
```

Create `server/.env` with:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/pulsedesk
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
PORT=5000
CLIENT_URL=http://localhost:5173
```

For the client, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` if the API is not available at its default URL.

Start the API and client in separate terminals:

```sh
cd server
npm run dev
```

```sh
cd client
npm run dev
```

Open the Vite URL printed by the client. Register an account to begin. Keep real environment files and secrets out of version control.

## API

The API base path is `/api`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Sign in |
| GET | `/incidents` | List and filter incidents |
| POST | `/incidents` | Create an incident |
| PATCH | `/incidents/:id` | Update an incident |
| DELETE | `/incidents/:id` | Delete an incident created by the signed-in user |
| GET | `/health` | Check API health |

Incident endpoints require an `Authorization: Bearer <token>` header. All authenticated users can view and update incidents; only the incident creator can delete one.

List filters include `page`, `limit`, `status`, `severity`, and `category`. Example:

```text
GET /api/incidents?page=1&limit=20&status=open&severity=critical&category=Database
```

## Tests

Run the server API tests with:

```sh
cd server
npm test
```
