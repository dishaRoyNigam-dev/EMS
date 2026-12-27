# Employee Management System (EMS)

A MERN stack web app to manage employees, attendance, leaves and tasks, with role-based access for **Admin**, **Team Lead** and **Employee**.

**Live demo:** https://ems-orpin-ten.vercel.app/login

## Features

- **Authentication:** JWT access token, rotating refresh token in an httpOnly cookie, password change
- **Employees and departments:** profiles, team lead assignment, directory
- **Attendance:** check-in, check-out, work hours, manual marking by admin
- **Leaves:** balances, apply, cancel, approve or reject
- **Tasks:** assign, submit, review, comments, file attachments, email reminders
- **Other:** salaries, holidays, announcements, settings, dashboards with charts

## Roles

| Action | Admin | Team Lead | Employee |
|---|---|---|---|
| Manage employees and departments | Yes | No | No |
| View employees | All | Own team and self | Directory only |
| Assign tasks | Anyone | Own team and self | No |
| Review leaves | Yes, except own and other admins’ | Own team’s employees | No |
| View all salaries | Yes | No | Own only |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, TanStack Query, Axios, Recharts |
| Backend | Node.js, Express 5, Zod, Multer, node-cron, Nodemailer |
| Database | MongoDB with Mongoose |
| Security | JWT, bcrypt, Helmet, CORS, rate limiting, input sanitising |

## Project Structure

```text
EMS/
├── backend/
│   ├── server.js          # starts the server
│   ├── src/
│   │   ├── config/        # environment and database
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API URLs
│   │   ├── controllers/   # business logic
│   │   ├── middlewares/   # auth, validation, uploads, errors
│   │   ├── validators/    # Zod schemas
│   │   ├── services/      # email and settings
│   │   ├── jobs/          # scheduled reminders
│   │   ├── seeders/       # first admin and demo data
│   │   └── utils/         # tokens, permissions, dates
│   └── tests/
└── frontend/
    └── src/
        ├── api/           # Axios calls
        ├── components/    # reusable UI
        ├── context/       # logged-in user
        ├── features/      # hooks and modals by module
        ├── layouts/       # admin and employee layouts
        └── pages/         # screens
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) 22.12 or newer
- [MongoDB](https://www.mongodb.com) installed locally, or a MongoDB Atlas account
- [Git](https://git-scm.com)

### 1. Clone the project

```bash
git clone https://github.com/dishaRoyNigam-dev/EMS.git
cd EMS
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env       # Windows Command Prompt: copy .env.example .env
```

Edit `backend/.env`:

| Variable | Meaning |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_URL` | Frontend URL, for example `http://localhost:5173` |
| `JWT_ACCESS_SECRET` | Long random text (32+ characters) |
| `JWT_REFRESH_SECRET` | A different long random text |
| `APP_TIMEZONE` | For example `Asia/Kolkata` |
| `SMTP_*`, `MAIL_FROM` | Optional. Emails are skipped if not set |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First admin. Password is required in production |

Generate a secret (run twice):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Add the demo data and start the server:

```bash
npm run seed
npm run dev
```

The API runs at `http://localhost:5000`. Check it at `http://localhost:5000/api/health`.

### 3. Set up the frontend

Open a second terminal in the project folder:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. No frontend `.env` file is needed locally, because Vite forwards `/api` to port 5000.

## Demo Accounts

Created by `npm run seed` in development, when `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are left at their defaults. **For local testing only.**

| Role | Email | Password |
|---|---|---|
| Admin | admin@ems.com | Admin@1234 |
| Team Lead | lead@ems.com | Lead@1234 |
| Employee | emp@ems.com | Emp@12345 |

## API Overview

All URLs start with `/api`. Most need the header `Authorization: Bearer <token>`.

| Module | Base path | Main actions |
|---|---|---|
| Auth | `/auth` | login, refresh, logout, me, change-password |
| Employees | `/employees` | create, list, update, status, salary |
| Departments | `/departments` | create, list, update, delete |
| Attendance | `/attendance` | check-in, check-out, my records, manage |
| Leaves | `/leaves` | apply, cancel, review, balance |
| Tasks | `/tasks` | assign, status, review, comments, attachments |
| Announcements | `/announcements` | create, list, update, delete |
| Holidays | `/holidays` | create, list, update, delete |
| Settings | `/settings` | view, update |
| Dashboard | `/dashboard` | admin and employee summaries |
| Health | `/health` | server and database status |

## Scripts

| Folder | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | Start with auto-reload |
| backend | `npm start` | Start for production |
| backend | `npm run seed` | Create admin and demo data |
| backend | `npm run reset-admin` | Reset admin password (needs `NEW_ADMIN_PASSWORD`) |
| backend | `npm test` | Run tests (needs a running MongoDB) |
| frontend | `npm run dev` | Start development server |
| frontend | `npm run build` | Create production build |
| frontend | `npm run lint` | Check code style |

Tests use `mongodb://127.0.0.1:27017/ems_test` unless `TEST_MONGO_URI` is set. Never point it at a real database. On Windows, run `npm test` from Git Bash.

## Deployment

**Backend (for example, Render)**

1. Set the root directory to `backend`, the build command to `npm install` and the start command to `npm start`.
2. Add the environment variables, with `NODE_ENV=production` and `TRUST_PROXY=1`.
3. Set `CLIENT_URL` to your frontend URL.

**Frontend (for example, Vercel)**

1. Set the root directory to `frontend`.
2. Set `VITE_API_URL` to `https://ems-orpin-ten.vercel.app/login`.
3. Deploy.

**Database:** create the first admin by running `npm run seed` with the production `MONGO_URI`, `NODE_ENV=production` and a strong `SEED_ADMIN_PASSWORD`.

## Known Limitations

- Uploaded files are stored on the server disk, so use persistent storage.
- `COOKIE_SAMESITE` is read but not yet applied. Production cookies use `SameSite=None`.
- Some browsers block cross-site cookies. Hosting both apps under one domain avoids this.

## 📸 Screenshots

### 🔐 Multi-Portal Login
![Login Page](screenshots/Login.png)

### 📊 Admin Dashboard
![Admin Dashboard](screenshots/Admin.png)

### 👥 Team Management
![Employees](screenshots/TeamLead.pngpng)

### ✅ Task Workflow
| Task Detail | Review Panel |
|-------------|--------------|
| ![Task](screenshots/tasks.png) | ![Review](screenshots/task-review.png) |

## Author

[dishaRoyNigam-dev](https://github.com/dishaRoyNigam-dev)
