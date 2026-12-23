# Drone Fleet Tracker

A multi-tenant drone fleet management application. Admins manage drones and client accounts inside their workspace. Clients see only drones assigned to them and can submit flight requests for review.

**Frontend demo:** https://drone-fleet-tracker-frontend.onrender.com/

**Repository:** https://github.com/pradeeporaon/drone-fleet-tracker

## Stack

- React, Vite and React Router
- Node.js and Express
- MongoDB Atlas with Mongoose
- JWT authentication and bcrypt password hashing

## Local setup

Use Node.js 22 or newer.

### Backend

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Set `MONGODB_URI` and a long random `JWT_SECRET` in `server/.env`, then start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:3000`. Check `http://localhost:3000/api/health`.

### Frontend

In another terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

`VITE_API_URL` is the API origin, such as `http://localhost:3000`. The frontend falls back to that origin when the variable is not set. Vite variables are public; never put credentials or secrets in a `VITE_` variable.

## Roles and workspace access

- Admin APIs use the workspace ID from the verified JWT. Client accounts are created inside that workspace, and drone reads, writes and assignments are scoped to it.
- Client drone reads are limited to drones assigned to the signed-in client in that workspace.
- Clients can request flights only for active drones assigned to them. Admins can review requests and change their status within their workspace.
- Passwords are hashed with bcrypt and are never returned by the user APIs.

## API

All routes below are under `/api`. Except for health and authentication, routes require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health check |
| POST | `/auth/register` | Public | Create an admin workspace and account |
| POST | `/auth/login` | Public | Sign in |
| GET | `/drones` | Admin, client | List workspace drones; clients see assigned drones only |
| GET | `/drones/:id` | Admin, client | Read a workspace drone; clients must be assigned |
| POST | `/drones` | Admin | Create a drone |
| PUT | `/drones/:id` | Admin | Update drone details |
| DELETE | `/drones/:id` | Admin | Delete a drone |
| PUT | `/drones/:id/assign` | Admin | Assign a same-workspace client |
| PUT | `/drones/:id/unassign` | Admin | Remove a client assignment |
| GET | `/users/clients` | Admin | List same-workspace client accounts and assignment counts |
| POST | `/users/clients` | Admin | Create a client account in the admin workspace |
| PATCH | `/users/clients/:id` | Admin | Update a same-workspace client's name or email |
| GET | `/flight-requests` | Admin, client | List workspace requests; clients see their own |
| POST | `/flight-requests` | Client | Submit a flight request |
| PATCH | `/flight-requests/:id/status` | Admin | Approve, reject or complete a request |

Flight requests use `pending`, `approved`, `rejected` and `completed` statuses. New submissions must be in the future and cannot overlap a pending or approved request for the same drone.

## Existing drone data

The drone model uses `workspaceId` and `assignedClientIds`, with serial numbers unique within a workspace. If an existing database has drones without a workspace, `server/migrateDrones.js` supports an explicit dry run. Set `MIGRATION_WORKSPACE_ID` to the intended workspace ID, review the output, then run `node migrateDrones.js --apply` from `server` to assign unscoped drone records. The script does not change indexes or run automatically at server startup. Review any legacy global serial-number index separately before changing it.

No migration command is run as part of normal startup. Keep database credentials in ignored `.env` files; do not commit them.

## Verification commands

```powershell
cd client
npm run build
npm run lint
```

The server package currently has no automated test script. Backend files can be syntax checked with `node --check <file>`.
