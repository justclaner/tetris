# Tetris

A full-stack Tetris game with accounts, saved game history, and customizable controls.

**Play it online:** https://tetris-client-chi.vercel.app/

## Screenshots

### Home Page
![Home Page](./assets/home-page.png)

### Customizable Board Sizes
<table width="100%">
  <tr>
    <td align="center" width="33.33%">
      <img src="./assets/small-board.png" alt="Small Board" width="100%" />
      <b>4x4 Board</b>
    </td>
    <td align="center" width="33.33%">
      <img src="./assets/normal-board.png" alt="Normal Board" width="100%" />
      <b>10x20 Board</b>
    </td>
    <td align="center" width="33.33%">
      <img src="./assets/large-board.png" alt="Large Board" width="100%" />
      <b>20x20 Board</b>
    </td>
  </tr>
</table>

### Customizable Keybinds
![Settings Page](./assets/settings-page.png)

### Game History
![Game History Page](./assets/game-history-page.png)


## Table of Contents

- [Features](#features)
- [How to Play](#how-to-play)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Running Locally](#running-locally)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Testing](#testing)
- [API](#api)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [License](#license)

## Features

- **Game modes:** Sprint (clear 40 lines as fast as you can) and Endless (survive as long as possible). Versus is coming soon.
- **Custom board sizes:** any width and height from 4 to 40.
- **Modern gameplay:** 7-bag randomizer, SRS rotation with wall kicks, hold piece, ghost piece, 5-piece next queue, lock delay, T-spins, combos, and back-to-back bonuses.
- **Accounts:** sign up, log in, and play as a guest if you don't want an account.
- **Game history:** every finished game is saved to your account and browsable with pagination.
- **Customizable controls:** rebind keys in Settings; they sync to your account.
- **Reproducible games:** each game stores its seed and board size.

## How to Play

### Online

1. Open the live site: https://tetris-client-chi.vercel.app/
2. Sign up for an account, or choose **Or play as a guest** on the login page (guest games aren't saved).
3. Pick a mode and board size on the home screen, then press **Play**.

### Modes

| Mode    | Goal                                                    |
| ------- | ------------------------------------------------------- |
| Sprint  | Clear 40 lines as fast as possible. Your time is saved. |
| Endless | Survive as long as possible and maximize your score.    |

### Default controls

All of these can be changed in **Settings** (gear icon in the navbar).

| Action                                                      | Default keys        |
| ----------------------------------------------------------- | ------------------- |
| Move left / right                                           | `←` / `→`           |
| Soft drop                                                   | `↓`                 |
| Rotate clockwise                                            | `↑` or `X`          |
| Rotate counter-clockwise                                    | `Z`                 |
| Hard drop                                                   | `Space`             |
| Hold                                                        | `C` or `Left Shift` |
| Pause                                                       | `P` or `Esc`        |
| Restart run (Sprint and Endless only; the run is not saved) | `R`                 |

## Tech Stack

**Client** (`client/`)

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Axios
- React Icons

**Server** (`server/`)

- Node.js + Express 5 + TypeScript
- MongoDB with Mongoose
- JWT authentication stored in an httpOnly cookie
- bcryptjs for password hashing
- Vitest, Supertest, and mongodb-memory-server for tests

**Hosting:** Vercel (two projects: client and server) and MongoDB Atlas.

## Project Structure

```
.
├── client/                 # React + Vite frontend
│   └── src/
│       ├── api/            # Axios calls to the server
│       ├── components/     # Reusable UI components
│       ├── context/        # Auth and settings providers
│       ├── game/           # Game engine (pure TypeScript, no React)
│       ├── hooks/          # useTetris, useSubmitGame, useGameHistory
│       ├── pages/          # Home, Game, GameHistory, Settings, Login, Signup
│       └── utils/
├── server/                 # Express API
│   ├── docs/api.md         # Endpoint reference
│   └── src/
│       ├── config/         # Database connection
│       ├── controllers/
│       ├── middleware/
│       ├── models/         # Mongoose models (User, Game, Settings)
│       ├── routes/
│       └── utils/
└── README.md
```

## Running Locally

### Prerequisites

- Node.js and npm
- A MongoDB database: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local `mongod`

### 1. Clone the repository

```bash
git clone https://github.com/justclaner/tetris.git
cd tetris
```

### 2. Start the server

```bash
cd server
npm install
cp .env.example .env     # then fill in the values (see Environment Variables)
npm run dev
```

The API runs on `http://localhost:<PORT>/api` by default (PORT is an env variable). Check it at `/api/health`.

### 3. Start the client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

### 4. (Optional) Seed sample data

```bash
cd server
npm run seed      # see src/seed.ts for what it creates
npm run clear     # removes seeded data
```

## Environment Variables

### Server (`server/.env`)

| Variable           | Required | Description                                                                            |
| ------------------ | -------- | -------------------------------------------------------------------------------------- |
| `MONGODB_URI`      | Yes      | MongoDB connection string                                                              |
| `JWT_TOKEN_SECRET` | Yes      | Long random string used to sign tokens                                                 |
| `JWT_EXPIRES_IN`   | No       | Token lifetime (default `7d`)                                                          |
| `CLIENT_URL`       | Yes      | Frontend origin allowed by CORS, with no trailing slash (e.g. `http://localhost:5173`) |
| `PORT`             | No       | The port that the server listens on                                                    |
| `NODE_ENV`         | No       | Set to `production` in deployments (enables `Secure` cookies)                          |

### Client (`client/.env`)

| Variable       | Required | Description                                                                                                                    |
| -------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL` | No       | API base URL including `/api`. Defaults to `http://localhost:6001/api`. Set to `/api` when deploying behind the proxy rewrite. |

Never commit real `.env` files. Commit a `.env.example` with placeholder values instead.

## Scripts

### Client

| Command           | Description                         |
| ----------------- | ----------------------------------- |
| `npm run dev`     | Start the Vite dev server           |
| `npm run build`   | Type-check and build for production |
| `npm run lint`    | Run ESLint                          |
| `npm run preview` | Preview the production build        |

### Server

| Command                          | Description                   |
| -------------------------------- | ----------------------------- |
| `npm run dev`                    | Start the API with hot reload |
| `npm run build`                  | Compile TypeScript to `dist/` |
| `npm start`                      | Run the compiled server       |
| `npm run typecheck`              | Type-check without emitting   |
| `npm test`                       | Run the test suite once       |
| `npm run test:watch`             | Run tests in watch mode       |
| `npm run seed` / `npm run clear` | Add / remove sample data      |

## Testing

```bash
cd server
npm test
```

Server tests run against an in-memory MongoDB, so no database setup is needed.

## API

The full endpoint reference (users, games, settings) is in [`server/docs/api.md`](server/docs/api.md).

Authentication uses an httpOnly `jwt_token` cookie set on register and login. A `Bearer` token in the `Authorization` header is also accepted.

## Deployment

The client and server are deployed as two separate Vercel projects from this one repository.

1. **Database:** create a MongoDB Atlas cluster and allow network access from Vercel (`0.0.0.0/0`, since function IPs aren't fixed).
2. **Server project:** import the repo with **Root Directory** `server` and set `MONGODB_URI`, `JWT_TOKEN_SECRET`, `CLIENT_URL`, and `NODE_ENV=production`.
3. **Client project:** import the same repo with **Root Directory** `client`, set `VITE_API_URL=/api`, and add a `client/vercel.json` that:
   - proxies `/api/*` to the server's URL (so the auth cookie is first-party), and
   - rewrites all other routes to `/index.html` for client-side routing.
4. After the first deploy, set the server's `CLIENT_URL` to the client's URL and redeploy the server.
