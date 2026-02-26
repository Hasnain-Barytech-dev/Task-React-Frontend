# TaskHub — Frontend

This is the frontend for **TaskHub**, built with **React 18**, **TypeScript**, and **Vite**. It's a single-page application that talks to the FastAPI backend for everything — authentication, task management, analytics, real-time updates — the works.

No CSS frameworks were used here. The entire design system is hand-written with CSS custom properties, which also powers the dark mode toggle. Just plain, clean CSS.

---

## What It Does

Here's what you get out of the box:

- **Login & Register** — Clean auth forms with input validation, error handling, and toast notifications. JWT tokens are stored in `localStorage` and automatically attached to every API request.
- **Dashboard** — Shows stats cards (total tasks, in progress, completed, overdue), a bar chart for tasks by priority, a pie chart for tasks by status, and a recent tasks table. All data comes from the analytics API.
- **Task List** — Full-text search, filter by status and priority, sort by date/title/priority, and pagination. Supports creating new tasks and navigating to task details.
- **Task Detail** — Displays all task info (status, priority, assignee, due date, tags), a comments section with user avatars and Markdown rendering, and a file attachments panel where you can upload, download, or delete files.
- **Task Forms** — Create and edit tasks with fields for title, description, status, priority, due date, assignee selection, tags, and an overdue email notification toggle. Bulk create is also available.
- **Analytics** — Pie chart for status distribution, line chart for creation vs completion trends, user performance table with completion rates, and a summary section.
- **Profile & Settings** — Edit your display name and toggle between dark and light mode.
- **Dark Mode** — Full theme support using CSS variables. The toggle flips `[data-theme]` on the root element, and everything updates instantly.
- **Real-time Updates** — WebSocket connection that auto-reconnects with exponential backoff. When someone creates or updates a task or adds a comment, you see it right away.
- **Responsive Layout** — Sidebar navigation that works on desktop and collapses on mobile. All pages are mobile-friendly.

---

## Tech Stack

| What           | Technology                |
|----------------|---------------------------|
| UI Library     | React 18                  |
| Language       | TypeScript 5.6            |
| Build Tool     | Vite 5.4                  |
| Router         | React Router DOM 6        |
| Charts         | Recharts 2.12             |
| Icons          | Lucide React              |
| Notifications  | react-hot-toast           |
| Date Utilities | date-fns 3.6              |
| Styling        | Custom CSS (no frameworks)|

---

## Getting Started

### Prerequisites

You need **Node.js 20+** and **npm** (or any other package manager you like). The backend API should be running on `http://localhost:8000` for the dev proxy to work.

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Dev Server

```bash
npm run dev
```

This fires up Vite's dev server at **`http://localhost:5173`**. It automatically proxies `/api` and `/ws` requests to `http://localhost:8000`, so you don't have to deal with CORS issues during development.

### 3. Build for Production

```bash
npm run build
```

This compiles TypeScript and bundles everything into the `dist/` folder using Vite. The output is ready to be served by any static file server (Nginx, Vercel, Netlify, etc.).

### 4. Preview the Build

```bash
npm run preview
```

This serves the production build locally so you can check it before deploying.

---

## Project Structure

```
frontend/
├── src/
│   ├── main.tsx                # React entry point, wraps app with providers
│   ├── App.tsx                 # Routes and protected route logic
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces for User, Task, Comment, etc.
│   ├── services/
│   │   └── api.ts              # Axios-like API service (fetch wrapper with auth headers)
│   ├── context/
│   │   ├── AuthContext.tsx      # Auth state provider (login, logout, token management)
│   │   ├── ThemeContext.tsx     # Dark/light mode toggle provider
│   │   └── WebSocketContext.tsx # WebSocket connection with auto-reconnect
│   ├── components/
│   │   └── Layout.tsx          # Sidebar + topbar layout wrapper
│   ├── pages/
│   │   ├── LoginPage.tsx       # Login form
│   │   ├── RegisterPage.tsx    # Registration form
│   │   ├── DashboardPage.tsx   # Stats cards, charts, recent tasks
│   │   ├── TaskListPage.tsx    # Task list with search, filter, sort, pagination
│   │   ├── TaskDetailPage.tsx  # Task info, comments, file attachments
│   │   ├── TaskFormPage.tsx    # Create/edit task form (also handles bulk create)
│   │   ├── AnalyticsPage.tsx   # Charts and performance tables
│   │   └── ProfilePage.tsx     # Profile editing and theme toggle
│   └── styles/
│       └── index.css           # Complete design system with CSS variables + dark mode
├── index.html                  # HTML entry point
├── vite.config.ts              # Vite config with API/WebSocket proxy
├── tsconfig.json               # TypeScript configuration
├── package.json                # Dependencies and scripts
├── Dockerfile                  # Multi-stage Docker build (Node → Nginx)
└── .dockerignore               # Files excluded from Docker build
```

---

## How It's Wired Up

### Routing

React Router handles navigation with these routes:

| Path                | Page            | Auth Required |
|---------------------|-----------------|---------------|
| `/login`            | Login           | No            |
| `/register`         | Register        | No            |
| `/dashboard`        | Dashboard       | Yes           |
| `/tasks`            | Task List       | Yes           |
| `/tasks/new`        | Create Task     | Yes           |
| `/tasks/:id`        | Task Detail     | Yes           |
| `/tasks/:id/edit`   | Edit Task       | Yes           |
| `/analytics`        | Analytics       | Yes           |
| `/profile`          | Profile         | Yes           |

All authenticated routes are wrapped in a `ProtectedRoute` component that redirects to `/login` if there's no valid user session.

### Context Providers

The app uses three React context providers instead of a state management library like Redux:

1. **AuthContext** — Manages user state, JWT token, login/logout functions. On mount, it checks `localStorage` for a saved token and validates it via `/api/auth/me`.
2. **ThemeContext** — Handles dark/light mode by toggling `data-theme` attribute on the document root. Preference is saved to `localStorage`.
3. **WebSocketContext** — Maintains a persistent WebSocket connection to `/ws/{token}`. Auto-reconnects on disconnect with exponential backoff. Broadcasts received events to subscribers.

### API Service

All API calls go through a centralized `services/api.ts` module. It:
- Automatically adds the `Authorization: Bearer <token>` header to every request
- Handles response parsing and error extraction
- Provides typed functions for every endpoint (login, register, getTasks, createTask, etc.)

### Styling

The CSS design system lives in `styles/index.css`. It uses CSS custom properties (variables) for:
- Colors, backgrounds, borders, shadows
- Typography (sizes, weights, line heights)
- Spacing, border radius, transitions

Dark mode is implemented by defining a second set of variable values under `[data-theme="dark"]`. When the theme toggle is flipped, the attribute changes and every component updates its colors instantly. No JS-based style calculations needed.

---

## Running with Docker

The `Dockerfile` uses a **multi-stage build**:

1. **Stage 1 (Node)** — Installs dependencies and builds the production bundle.
2. **Stage 2 (Nginx)** — Copies the built files from stage 1 and serves them via Nginx. The Nginx config handles:
   - SPA routing (`try_files $uri /index.html`)
   - Proxying `/api` requests to the backend
   - Proxying `/ws` WebSocket connections to the backend

```bash
docker build -t taskhub-frontend .
docker run -p 80:80 taskhub-frontend
```

The final image is very small (~25MB) since it only includes Nginx and the static build output.

For the full stack with backend, database, and Redis, use Docker Compose from the project root:

```bash
docker-compose up --build
```

The frontend will be available at `http://localhost` (port 80).

---

## Deployment

### Deploying to Vercel

The frontend is currently deployed on **Vercel** at `https://task-react-frontend.vercel.app`.

To deploy your own:

1. **Push** this frontend folder to a GitHub repo (or a subfolder of a mono-repo).
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import your repo.
3. Configure the build settings:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend` (if it's inside a mono-repo)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add an **environment variable** or configure the Vite config to point API requests to your deployed backend:
   - If the backend is on Render, set up a rewrite rule in `vercel.json`:
     ```json
     {
       "rewrites": [
         { "source": "/api/:path*", "destination": "https://your-backend.onrender.com/api/:path*" },
         { "source": "/ws/:path*", "destination": "https://your-backend.onrender.com/ws/:path*" }
       ]
     }
     ```
5. Hit **Deploy**. Vercel will build and serve the app.

### Deploying to Netlify

1. Push to GitHub.
2. Connect the repo in Netlify.
3. Set **Build Command** to `npm run build` and **Publish Directory** to `dist`.
4. Add a `_redirects` file in the `public/` folder for SPA routing:
   ```
   /*    /index.html   200
   ```
5. Set up proxy redirects for the API in `netlify.toml` or `_redirects`.

### Deploying with Docker (Self-hosted)

The Docker image includes Nginx and handles SPA routing + API proxying out of the box:

```bash
docker build -t taskhub-frontend .
docker run -d -p 80:80 taskhub-frontend
```

For the API proxy to work inside Docker, the backend service needs to be reachable at `http://backend:8000`. This is already configured if you're using `docker-compose`.

If deploying the Docker image standalone (not with Compose), you'll need to update the Nginx config in the Dockerfile to point `/api` and `/ws` to your actual backend URL.

---

## A Few Notes

- The Vite dev server proxy is configured in `vite.config.ts`. It forwards `/api/*` to `http://localhost:8000` and `/ws/*` as a WebSocket proxy. This only works in development — in production, Nginx or Vercel handles the proxying.
- There are **no unit tests** in this frontend yet. If you want to add them, React Testing Library + Vitest would be a nice fit with the existing Vite setup.
- The token refresh mechanism isn't implemented. Tokens expire after 24 hours (set on the backend). After expiry, the user gets redirected to login.
- **No CSS frameworks** — everything is custom CSS. If you're adding new components, follow the existing variable-based pattern in `styles/index.css` so dark mode works automatically.
