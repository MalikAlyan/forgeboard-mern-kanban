# 🔧 Forgeboard

A full-stack **MERN** project & task management app — a Trello/Asana-style Kanban board with
JWT auth, role-based access, drag-and-drop, and a distinctive "workshop blueprint" visual
identity.
> **Why this domain?** A Kanban-style project manager exercises the full breadth of full-stack
> skills — relational data (Org → Project → Task → Comment), real drag-and-drop state with
> server-persisted ordering, and multi-tier permissions (admin / project owner / member) — in a
> way that a typical CRUD or e-commerce project doesn't.

![Tech](https://img.shields.io/badge/stack-MERN-14213D) ![Auth](https://img.shields.io/badge/auth-JWT-F2A93B) ![License](https://img.shields.io/badge/license-MIT-3C9D6C)


## 🌐 Live demo

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/MalikAlyan/forgeboard-mern-kanban)

Demo logins:  
Admin: `admin@forgeboard.dev` / `Admin123!`  
Member: `sam@forgeboard.dev` / `Member123!`

The demo runs on Vercel: the React app is served as static files and the Express API runs as a serverless function. Demo data lives in temporary storage, so changes reset from time to time.

### Deploying it yourself
- **Vercel (free, no card):** import the repo at vercel.com/new and click Deploy. `vercel.json` builds `client/` and serves `api/index.js` (the Express app) as a serverless function.
- **Any Node host (Render, Railway):** `npm run build` then `npm start`. Express serves both the API and the built React app. A `render.yaml` blueprint is included.

---

## ✨ Features

- **JWT authentication** — register/login with bcrypt-hashed passwords, 7-day tokens
- **Role-based access control** — the first registered user becomes the workspace **admin**;
  everyone else joins as a **member**. Admins get a dedicated admin panel; regular members don't.
- **Projects** — create projects, add/remove teammates by email, ownership-based permissions
- **Kanban board with real drag-and-drop** — move tasks between Todo → In Progress → Review →
  Done; card order is persisted to the backend, not just visual
- **Task CRUD** — title, description, priority, assignee, due date, plus a threaded comment
  section per task
- **Search, filter & sort** — filter the board by text search, priority, or assignee
- **Admin dashboard** — promote/demote members, delete accounts, see completion stats across
  every project in the workspace
- **Distinctive UI** — a custom "shop ticket" task card (perforated edge + priority rivet pin) on
  a blueprint-grid board, built with a deliberate navy/amber/paper palette and a
  Space Grotesk + Inter + IBM Plex Mono type system
- **Zero external services required** — runs on a lightweight JSON file store, no MongoDB
  install/Atlas account needed. (See [Swapping in MongoDB](#swapping-in-mongodb) if you'd rather
  use it.)

---

## 🧱 Tech stack

| Layer          | Technology                                              |
|----------------|----------------------------------------------------------|
| Frontend       | React 18 (Vite), React Router 6, Axios                  |
| Drag-and-drop  | `@hello-pangea/dnd` (maintained `react-beautiful-dnd` fork) |
| Backend        | Node.js, Express                                         |
| Auth           | `jsonwebtoken`, `bcryptjs`                               |
| Data store     | JSON file store (custom lightweight engine, `server/src/utils/db.js`) |
| Dev tooling    | Nodemon, Vite dev server + proxy                         |

---

## 📁 Project structure

```
forgeboard/
├── server/                  # Express API
│   ├── src/
│   │   ├── index.js         # App entry point
│   │   ├── routes/          # auth, users, projects, tasks
│   │   ├── middleware/      # JWT auth + admin-role guard
│   │   ├── utils/           # JSON file "database" engine + seed script
│   │   └── data/            # generated at runtime (gitignored)
│   ├── .env.example
│   └── package.json
├── client/                  # React (Vite) frontend
│   ├── src/
│   │   ├── pages/           # Login, Register, Dashboard, Board, Admin
│   │   ├── components/      # AppShell, Column, TaskCard, TaskModal, MembersModal, Modal
│   │   ├── context/          # AuthContext
│   │   └── api/              # Axios client
│   └── package.json
└── README.md
```

---

## 🚀 Setup & running locally

You'll need **Node.js 18+** installed.

### 1. Clone / open the project in VS Code

```bash
cd forgeboard
```

### 2. Backend setup

```bash
cd server
npm install
cp .env.example .env
npm run seed      # creates demo admin + member accounts and sample data
npm run dev       # starts the API on http://localhost:5000
```

The seed script prints two demo logins you can use immediately:

```
Admin  -> admin@forgeboard.dev / Admin123!
Member -> sam@forgeboard.dev   / Member123!
```

Leave this terminal running.

### 3. Frontend setup (in a second terminal)

```bash
cd client
npm install
npm run dev       # starts Vite on http://localhost:5173
```

Open **http://localhost:5173** in your browser. The Vite dev server proxies `/api/*` requests to
`http://localhost:5000`, so no CORS configuration is needed in development.

### 4. Try it out

- Log in with the seeded admin account, or register a brand-new account (the **first** account
  ever registered becomes admin; every account after that is a regular member).
- Open the "Forgeboard Launch" sample project to see the Kanban board.
- Drag a ticket between columns — reload the page and confirm the position stuck.
- Click a ticket to edit it, change its assignee, or leave a comment.
- As the admin, visit **Admin** in the top nav to manage member roles.
- Log in as `sam@forgeboard.dev` (a regular member) and confirm the Admin link is gone and
  `/admin` redirects away — that's the role-based access control in action.

---

## 🔐 Environment variables (server/.env)

```
PORT=5000
JWT_SECRET=replace_this_with_a_long_random_string
```

Copy `server/.env.example` to `server/.env` and set your own `JWT_SECRET` before deploying
anywhere public.

---

## 📡 API route documentation

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Route              | Auth | Description                                   |
|--------|---------------------|------|------------------------------------------------|
| POST   | `/auth/register`    | —    | Create an account. First user ever = `admin`.  |
| POST   | `/auth/login`        | —    | Log in, returns `{ token, user }`.             |
| GET    | `/auth/me`           | ✅    | Get the current logged-in user.                |

### Users (admin management)

| Method | Route                  | Auth        | Description                          |
|--------|--------------------------|-------------|----------------------------------------|
| GET    | `/users`                | ✅           | List all users (lightweight directory). |
| PATCH  | `/users/:id/role`       | ✅ admin     | Change a user's role (`admin`/`member`). |
| DELETE | `/users/:id`            | ✅ admin     | Delete a user account.                 |

### Projects

| Method | Route                                | Auth               | Description                              |
|--------|----------------------------------------|--------------------|---------------------------------------------|
| GET    | `/projects`                           | ✅                  | List projects you own or belong to (admins see all). |
| POST   | `/projects`                           | ✅                  | Create a project.                        |
| GET    | `/projects/:id`                       | ✅ member of project | Get one project.                        |
| PATCH  | `/projects/:id`                       | ✅ owner/admin      | Edit name/description.                   |
| DELETE | `/projects/:id`                       | ✅ owner/admin      | Delete a project (and its tasks).        |
| POST   | `/projects/:id/members`               | ✅ owner/admin      | Add a member by email.                   |
| DELETE | `/projects/:id/members/:userId`       | ✅ owner/admin      | Remove a member.                         |

### Tasks

| Method | Route                          | Auth               | Description                                                        |
|--------|----------------------------------|--------------------|----------------------------------------------------------------------|
| GET    | `/tasks?projectId=`             | ✅ member of project | List tasks. Supports `?search=&status=&priority=&assigneeId=&sortBy=&sortDir=`. |
| POST   | `/tasks`                         | ✅ member of project | Create a task (`projectId` in body).                                |
| PATCH  | `/tasks/:id`                     | ✅ member of project | Edit title/description/priority/assignee/dueDate.                  |
| PATCH  | `/tasks/:id/move`                | ✅ member of project | Drag-and-drop: `{ status, position }` — reindexes column ordering. |
| DELETE | `/tasks/:id`                     | ✅ member of project | Delete a task.                                                      |
| GET    | `/tasks/:id/comments`            | ✅ member of project | List comments on a task.                                           |
| POST   | `/tasks/:id/comments`            | ✅ member of project | Post a comment.                                                     |

---

## 🗄️ Swapping in MongoDB

The data-access layer is isolated in `server/src/utils/db.js`, exposing `findAll`, `findById`,
`insert`, `updateById`, `removeById`, etc. To move to MongoDB/Mongoose:

1. Define Mongoose schemas mirroring the shapes in `server/src/utils/seed.js`.
2. Reimplement the functions in `db.js` using Mongoose queries with the same signatures.
3. No route file needs to change, since routes only call the `db` module's functions.

---

## 🧪 What was tested before delivery

Both servers were installed and run for real, and the following flows were verified against a
live instance (via direct API requests and a real headless-browser session):

- Register → first account becomes admin, later accounts become members
- Login, `/auth/me`, invalid credential rejection
- Project create/list/get, adding a member by email
- Task create, edit, filter by priority/search text
- Drag-and-drop move via the UI, confirmed to persist across a full page reload
- Role protection: a member gets a 403 from admin-only routes, and the Admin nav link / `/admin`
  route are both unreachable for non-admins
- Unauthenticated requests are rejected with 401

---

## 📄 License

MIT — do whatever you'd like with this for your own portfolio or learning.
