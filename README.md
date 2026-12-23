# PulseDesk-Incident Management System

IncidentHub is a MERN incident management app for reporting incidents, tracking their status, and coordinating ownership from a shared dashboard. It includes a React and Vite frontend, an Express API, MongoDB persistence, and JWT authentication.

It's a digital complaint register for technical problems. It records what's broken, how serious it is, who is fixing it and whether it's fixed.

Example: Your college website stops showing exam results.

Someone reports "Result page not opening" and marks it Critical.
It's assigned to a technician, and the status becomes In Progress.
After the fix, it becomes Resolved.
If it happens again, the old record is there to check.

Where it can be used

IT companies: website, server or app failures.
Colleges: lab computers, Wi-Fi or portal problems.
Offices: printer, network or login issues.

##  deployment

- **Live Demo:** [incident-management-frontend-iota.vercel.app](https://incident-management-frontend-iota.vercel.app)
- **API health:** [incidenthub-backend.vercel.app/api/health](https://incidenthub-backend.vercel.app/api/health)

## Features

- Register and sign in with bcrypt-hashed passwords and seven-day JWTs.
- Create, view, update, and delete incidents. Signed-in users can view and update incidents; only the creator can delete one.
- Track severity, category, assignee, status, and status-change history.
- Filter incidents by status, severity, and category, and paginate the queue.
- View dashboard counts for all, open, in-progress, resolved, and critical incidents.
- Search the currently loaded incident page by title, details, or assignee.
- Validate API input and protect routes with authentication middleware.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JWT, bcryptjs |
| API protection | Helmet, CORS, express-rate-limit |
| Backend checks | Node.js test runner, Supertest |

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|VITE_API_URL| API[Express API on Vercel]
  API --> Auth[JWT authentication]
  API --> DB[(MongoDB Atlas)]
  Auth --> API
```

The Express app is exported separately from the local development listener. Vercel runs the app as a serverless function; local development uses `server/src/localServer.js`.

## Repository layout

```text
client/
  public/
  src/
    App.jsx
    App.css
    index.css
  package.json
  vite.config.js
server/
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    app.js
    server.js
    localServer.js
  test/
  package.json
refer-imgs/
```

## Setup

### Requirements

- Node.js and npm
- MongoDB, local or hosted

### Install dependencies

From the repository root:

```sh
npm --prefix server install
npm --prefix client install
```

### Environment variables

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` for local development.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Backend | MongoDB connection string |
| `JWT_SECRET` | Backend | Private signing secret, at least 32 characters |
| `CLIENT_URL` | Backend | Allowed frontend origin for CORS |
| `PORT` | Backend | Local API port; defaults to `5000` |
| `VITE_API_URL` | Frontend | API base URL ending in `/api` |

Never commit real `.env` files or credentials. The frontend API URL is public and is embedded in its production bundle.

### Run locally

Start the API and client in separate terminals from the repository root:

```sh
npm --prefix server run dev
```

```sh
npm --prefix client run dev
```

The API defaults to `http://localhost:5000` and Vite prints the client URL when it starts.

## API

The backend serves its application API under `/api`.

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| GET | `/` | No | API liveness check |
| GET | `/api/health` | No | API and database health |
| POST | `/api/auth/register` | No | Register an account |
| POST | `/api/auth/login` | No | Sign in and receive a JWT |
| GET | `/api/incidents` | Yes | List incidents, pagination, and dashboard counts |
| POST | `/api/incidents` | Yes | Create an incident |
| PATCH | `/api/incidents/:id` | Yes | Update an incident |
| DELETE | `/api/incidents/:id` | Yes | Delete an incident created by the signed-in user |

Incident requests use `Authorization: Bearer <token>`. List filters include `page`, `limit`, `status`, `severity`, and `category`:

```text
GET /api/incidents?page=1&limit=20&status=open&severity=critical&category=Database
```

## Screenshots

### Xerocode session

![Xerocode session](refer-imgs/xerocode1.png)

### Zerocode project view

![Zerocode project view](refer-imgs/zerocode3.png)

### Incident dashboard

![Incident dashboard](refer-imgs/dashboard.png)

### Incident queue

![Incident queue](refer-imgs/incident-queue.png)

## Vercel deployment

Deploy this GitHub repository as two Vercel projects:

1. **Frontend:** set the project root directory to `client`. Use `npm run build` and `dist` as the output directory. Set `VITE_API_URL` to the backend URL ending in `/api`.
2. **Backend:** set the project root directory to `server`. Configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` in Vercel’s environment settings.

Set `CLIENT_URL` to the frontend’s exact origin, including `https://` and without a trailing path. Redeploy after changing environment variables. Never place database credentials or JWT secrets in frontend variables.

## Testing

Run the backend API tests and build the frontend with:

```sh
npm --prefix server test
npm --prefix client run build
```
