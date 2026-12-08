# Tetris API

Base URL (local): `http://localhost:5050`

Requests and responses are JSON. Endpoints with an **Auth: required** line need authentication: either the header `Authorization: Bearer <token>` or the httpOnly `jwt_token` cookie set by register/login (browser clients must send requests with credentials). If both are present, the header is used. All other endpoints are public.

Errors are returned as `{ "error": string }`.

## Types

```ts
User   = { _id: string, username: string, email: string, createdAt: string, updatedAt: string }
Stats  = { score: number, lines: number, timeMs: number, pieces: number }
BoardConfig = { width: number, height: number }
Player = { kind: "user" | "cpu", userId?: string, cpuLevel?: number, won?: boolean, stats: Stats }
Game   = { _id: string, matchId?: string, mode: "sprint40" | "endless" | "versus",
           endReason: "completed" | "topout" | "quit", players: Player[], seed: number,
           boardConfig: BoardConfig, createdAt: string, updatedAt: string }
```

---

## Health

### GET `/api/health`

Checks that the server is up.

- **Output:** `{ ok: boolean }`

---

## Users

### GET `/api/users`

List users, newest first.

- **Query (all optional):** `id: string`, `username: string`, `email: string`, `page: string` (default `"1"`), `perPage: string` (default `"50"`)
- **Output:** `User[]`
- **Notes:** `username` and `email` are case-insensitive partial matches. If `id` is given, the other filters are ignored.

### POST `/api/users/register`

Create an account.

- **Body:** `{ username: string, email: string, password: string }`
- **Output (201):** `{ user: User, token: string }`
- **Notes:**
  - `username` is 3-20 characters of letters, digits, or `_`. `password` is at least 8 characters.
  - Also sets an httpOnly `jwt_token` cookie (7 days; `Secure` and `SameSite=None` in production).

### POST `/api/users/login`

Log in.

- **Body:** `{ username: string, password: string }`
- **Output:** `{ user: User, token: string }`
- **Notes:**
  - Returns 401 for wrong credentials.
  - Also sets an httpOnly `jwt_token` cookie (7 days; `Secure` and `SameSite=None` in production).

### GET `/api/users/current`

Get the logged-in user. Clients that can't read the httpOnly cookie use this to find out who is logged in.

- **Auth:** required
- **Body:** none
- **Output:** `User`
- **Notes:** returns 401 if the token is missing, invalid, or expired, or if the user no longer exists (for example, a deleted account whose cookie is still valid).

### POST `/api/users/logout`

Log out by clearing the `jwt_token` cookie.

- **Body:** none
- **Output:** `{ ok: boolean }`
- **Notes:** does not require authentication and succeeds even if no cookie is set. Tokens are stateless, so this does not invalidate JWTs already issued: a copied `Bearer` token stays valid until it expires.

### PUT `/api/users/update`

Update the logged-in user's username and/or email.

- **Auth:** required
- **Body:** `{ username?: string, email?: string }`
- **Output:** `User`
- **Notes:** if the body is empty, the current user is returned unchanged.

### DELETE `/api/users/delete`

Delete the logged-in user's account.

- **Auth:** required
- **Body:** none
- **Output:** `{ acknowledged: boolean, deletedCount: number }`

---

## Games

### GET `/api/games`

List games, newest first.

- **Query (all optional):** `id: string`, `username: string`, `mode: "sprint40" | "endless" | "versus"`, `seed: string` (integer), `page: string` (default `"1"`), `perPage: string` (default `"50"`)
- **Output:** `Game[]`, plus an `X-Total-Count` response header with the number of games matching the filters (ignoring pagination).
- **Notes:** `username` is an exact match, and an unknown username returns `[]`. If `id` is given, the other filters are ignored. An invalid `mode` or `seed` returns 400.

### POST `/api/games/create`

Save a finished game for the logged-in user.

- **Auth:** required
- **Body:**
  ```ts
  {
    mode: "sprint40" | "endless" | "versus",
    endReason: "completed" | "topout" | "quit",
    seed: number,                 // integer
    boardConfig?: BoardConfig,    // integers 4-40, defaults to 10x20
    stats: Stats,                 // the submitting player's stats (pieces defaults to 0)
    won?: boolean,                // versus only
    matchId?: string,             // 8-64 chars, versus vs. humans
    cpuOpponents?: { cpuLevel: number, stats: Stats }[]   // cpuLevel 1-10, versus vs. CPUs
  }
  ```
- **Output (201):** `Game`
- **Notes:**
  - `sprint40` and `endless` must not include `matchId` or `cpuOpponents`.
  - `versus` needs exactly one of `matchId` or a non-empty `cpuOpponents`.
  - `endless` cannot have `endReason: "completed"`.
  - A `sprint40` game with `endReason: "completed"` needs `stats.lines >= 40`.
  - Your own player entry comes from the token, so don't send a user id.
  - With a `matchId`, the first player's submission creates the game and the opponent's submission with the same `matchId` is added to it. Submitting the same `matchId` twice returns 409.

### DELETE `/api/games/:gameId`

Delete a game you played in.

- **Auth:** required
- **Output:** `{ acknowledged: boolean, deletedCount: number }`
- **Notes:** 404 if the game doesn't exist or you weren't a player.

---

## Settings

Per-user settings, stored as one document per user. Both endpoints require auth.

```ts
ControlAction =
  "moveLeft" |
  "moveRight" |
  "softDrop" |
  "rotateCW" |
  "rotateCCW" |
  "hardDrop" |
  "hold" |
  "pause" |
  "restart";
Controls = Record<ControlAction, string[]>; // KeyboardEvent.code values
Settings = { controls: Controls };
```

### GET `/api/settings`

- **Auth:** required
- **Output:** `Settings`
- **Notes:** returns the default settings if the user has never saved any. Missing actions are filled in with defaults.

### PUT `/api/settings`

- **Auth:** required
- **Body:** `{ controls?: Controls }` (at least one field)
- **Output:** `Settings`
- **Notes:** `controls` must include every action with 1-2 alphanumeric key codes, and no key may appear twice (400 otherwise).
