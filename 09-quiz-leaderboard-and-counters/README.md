# Quiz Leaderboard and View Counters

This example uses Express and Redis to count post views and keep quiz scores in a leaderboard.

## Start the API

From this folder, install dependencies and start the server:

```sh
pnpm install
pnpm dev
```

Redis must be running. The app connects to `REDIS_URL` if it is set, or to `redis://localhost:6379` otherwise. The HTTP server listens on `PORT`, or port `3000` by default.

## API endpoints

### Count a post view

```http
POST /post/:id/view
```

Replace `:id` with a post ID, for example `/post/42/view`. The app increments the Redis key `post:42:views` and returns the updated count:

```json
{ "postId": "42", "views": 1 }
```

### Add points to a user's score

```http
POST /leaderboard/score
Content-Type: application/json
```

Send a user ID and a finite numeric score in the body:

```json
{ "userId": "sam", "score": 10 }
```

The score is added to the user's existing total in the `leaderboard:global` sorted set. The response includes the new total:

```json
{ "userId": "sam", "score": 10 }
```

If Sam later earns 5 points, the total becomes 15. Invalid input returns HTTP 400.

### Get the leaderboard

```http
GET /leaderboard
GET /leaderboard?limit=5
```

Returns users in descending score order. The optional `limit` defaults to 10 and must be an integer from 1 through 100. Each entry includes a one-based rank, user ID, and score:

```json
{
  "leaderboard": [
    { "userId": "sam", "score": 15, "rank": 1 },
    { "userId": "lee", "score": 12, "rank": 2 }
  ]
}
```

### Get one user's rank

```http
GET /leaderboard/:userId/rank
```

For example, `/leaderboard/sam/rank` returns:

```json
{ "userId": "sam", "rank": 1, "score": 15 }
```

The API counts ranks from 1. If the user has no score in the leaderboard, it returns HTTP 404.

## Redis commands used

Redis sorted sets store a collection of unique members, each with a numeric score, and keep those members ordered by score.

### `INCR`

```text
INCR key
```

Adds 1 to the integer stored at `key` and returns the new value. If the key does not exist, Redis starts it at 0 before incrementing. This app uses it for post view counts:

```text
INCR post:42:views
```

### `ZINCRBY`

```text
ZINCRBY key amount member
```

Adds `amount` to a member's score in a sorted set and returns the updated score. Redis creates the set or member when necessary. This app uses it to add quiz points:

```text
ZINCRBY leaderboard:global 10 sam
```

### `ZREVRANGE`

```text
ZREVRANGE key start stop WITHSCORES
```

Returns sorted-set members from highest score to lowest. `start` and `stop` are zero-based positions; `WITHSCORES` includes each member's score. The app uses this command to get the top leaderboard entries. For example, positions `0` through `2` return up to three users.

### `ZREVRANK`

```text
ZREVRANK key member
```

Returns a member's zero-based position when sorted from highest score to lowest. For example, the top member has Redis rank `0`; the app adds 1 so API ranks start at `1`. If the member is absent, Redis returns no rank (`null`).

## Async error handling

Each route is passed through the `route` helper. It catches errors from asynchronous work, logs them, and sends an HTTP 500 response if the response has not already been sent. This avoids repeating the same `try`/`catch` block in every endpoint.
