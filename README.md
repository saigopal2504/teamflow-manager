# TeamFlow Manager

A full-stack team task management web app built with the MERN stack.

## Live Demo

- **Frontend:** [https://teamflow-client.up.railway.app](https://teamflow-client.up.railway.app)
- **Backend API:** [https://teamflow-server.up.railway.app/api/health](https://teamflow-server.up.railway.app/api/health)

## Features

- **Authentication** — JWT-based signup/login with bcrypt password hashing
- **Role-Based Access Control** — Global Admin / Member roles + per-project Admin / Member roles
- **Projects** — Create, update, delete projects; invite members by email
- **Tasks** — Create tasks with title, description, priority, due date, assignee; Kanban board + list view
- **Dashboard** — Task stats, completion rate, overdue count, recent activity
- **My Tasks** — View and update status of tasks assigned to you
- **Admin Panel** — Manage all users, change roles, delete accounts

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| State | Zustand + TanStack Query |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas + Mongoose |
| Auth | JWT + bcryptjs |
| Deployment | Railway |

## Project Structure

```
teamflow/
├── client/          # React frontend (Vite)
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Route pages
│   │   ├── store/        # Zustand auth store
│   │   └── lib/          # API client + utilities
│   └── package.json
└── server/          # Express backend
    ├── src/
    │   ├── config/       # DB connection
    │   ├── controllers/  # Route handlers
    │   ├── middleware/    # Auth + access control
    │   ├── models/       # Mongoose schemas
    │   └── routes/       # Express routers
    └── package.json
```

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Fill in MONGO_URI and JWT_SECRET in .env
npm run dev
```

### Frontend Setup

```bash
cd client
npm install
# For local dev, the Vite proxy handles /api → localhost:5000
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Environment Variables

### Server (`server/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 5000) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | Token expiry (default: 7d) |
| `CLIENT_URL` | Frontend URL for CORS |

### Client (`client/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API base URL |

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/me` | Update profile |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/members` | Add member |
| DELETE | `/api/projects/:id/members/:userId` | Remove member |
| PUT | `/api/projects/:id/members/:userId` | Update member role |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/dashboard` | Dashboard stats |
| GET | `/api/tasks/my` | My assigned tasks |
| GET | `/api/tasks/project/:projectId` | Project tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Get task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| PUT | `/api/users/:id/role` | Update user role |
| DELETE | `/api/users/:id` | Delete user |
| GET | `/api/users/search?email=` | Search users |

## Deployment on Railway

### Backend Service
1. Create a new Railway project
2. Add a service from GitHub repo, set root directory to `server/`
3. Add environment variables (MONGO_URI, JWT_SECRET, CLIENT_URL)
4. Railway auto-detects Node.js and runs `npm start`

### Frontend Service
1. Add another service in the same Railway project, root directory `client/`
2. Set `VITE_API_URL` to your backend Railway URL + `/api`
3. Railway builds with `npm run build` and serves the `dist/` folder

### MongoDB Atlas
1. Create a free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Add a database user and whitelist `0.0.0.0/0` for Railway IPs
3. Copy the connection string to `MONGO_URI`

## Role-Based Access Control

### Global Roles
- **Admin** — Can manage all users, access admin panel
- **Member** — Default role for new signups

### Project-Level Roles
- **Owner** — Full control: edit/delete project, manage members, all task operations
- **Project Admin** — Can create/edit/delete tasks, manage members
- **Member** — Can view tasks, update status of assigned tasks

> The first user to sign up with role "admin" gets global admin access. Subsequent admin signups are downgraded to member.

## License

MIT
