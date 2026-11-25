# Tetris API

Base URL (local): `http://localhost:5050`

Requests and responses are JSON. Endpoints marked need the header `Authorization: Bearer <token>` (token comes from register or login).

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
- **Notes:** `username` is 3-20 characters of letters, digits, or `_`. `password` is at least 8 characters.

### POST `/api/users/login`

Log in.

- **Body:** `{ username: string, password: string }`
- **Output:** `{ user: User, token: string }`
- **Notes:** returns 401 for wrong credentials.

### PUT `/api/users/update`

Update the logged-in user's username and/or email.

- **Body:** `{ username?: string, email?: string }`
- **Output:** `User`
- **Notes:** if the body is empty, the current user is returned unchanged.

### DELETE `/api/users/delete`

Delete the logged-in user's account.

- **Body:** none
- **Output:** `{ acknowledged: boolean, deletedCount: number }`

---

## Games

### POST `/api/games/create`

Save a finished game for the logged-in user.

- **Body:**
  ```ts
  {
    mode: "sprint40" | "endless" | "versus",
    endReason: "completed" | "topout" | "quit",
    seed: number,                 // integer
    stats: Stats,                 // the submitting player's stats
    won?: boolean,                // versus only
    matchId?: string,             // 8-64 chars, versus vs. humans
    cpuOpponents?: { cpuLevel: number, stats: Stats }[]   // cpuLevel 1-10, versus vs. CPUs
  }
  ```
- **Output (201):** `Game`
- **Notes:**
  - `sprint40` and `endless` must not include `matchId` or `cpuOpponents`.
  - `versus` needs exactly one of `matchId` or a non-empty `cpuOpponents`.
  - A `sprint40` game with `endReason: "completed"` needs `stats.lines >= 40`.
  - Your own player entry comes from the token, so don't send a user id.
  - With a `matchId`, the first player's submission creates the game and the opponent's submission with the same `matchId` is added to it. Submitting the same `matchId` twice returns 409.

### DELETE `/api/games/:gameId`

Delete a game you played in.

- **Output:** `{ acknowledged: boolean, deletedCount: number }`
- **Notes:** 404 if the game doesn't exist or you weren't a player.
