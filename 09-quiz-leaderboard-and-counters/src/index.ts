import "dotenv/config";
import express, { type Request, type Response } from "express";
import Redis from "ioredis";

const app = express();
app.use(express.json());

const redisUrl = process.env.REDIS_URL as string | undefined;
const redis = new Redis(redisUrl || "redis://localhost:6379");

const LEADERBOARD_KEY = "leaderboard:global";

type AsyncRoute = (req: Request, res: Response) => Promise<void>;
const route = (handler: AsyncRoute) => (req: Request, res: Response) => {
    void handler(req, res).catch((error: unknown) => {
        console.error("API request failed:", error);
        if (!res.headersSent) res.status(500).json({ error: "Internal Server Error" });
    });
};

app.post("/post/:id/view", route(async (req, res) => {
    const { id } = req.params;
    const views = await redis.incr(`post:${id}:views`);
    res.json({ postId: id, views });
}));

app.post("/leaderboard/score", route(async (req, res) => {
    const { userId, score } = req.body as { userId?: unknown; score?: unknown };
    if (typeof userId !== "string" || !userId.trim() ||
        typeof score !== "number" || !Number.isFinite(score)) {
        res.status(400).json({ error: "userId (string) and score (finite number) are required" });
        return;
    }

    const normalizedUserId = userId.trim();
    const totalScore = await redis.zincrby(LEADERBOARD_KEY, score, normalizedUserId);
    res.json({ userId: normalizedUserId, score: Number(totalScore) });
}));

app.get("/leaderboard", route(async (req, res) => {
    const rawLimit = req.query.limit ?? "10";
    const limit = typeof rawLimit === "string" ? Number(rawLimit) : NaN;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        res.status(400).json({ error: "limit must be an integer between 1 and 100" });
        return;
    }

    const rows = await redis.zrevrange(LEADERBOARD_KEY, 0, limit - 1, "WITHSCORES");
    const leaderboard = Array.from({ length: rows.length / 2 }, (_, index) => ({
        userId: rows[index * 2],
        score: Number(rows[index * 2 + 1]),
        rank: index + 1,
    }));
    res.json({ leaderboard });
}));

app.get("/leaderboard/:userId/rank", route(async (req, res) => {
    const userId = req.params.userId;
    if (typeof userId !== "string") {
        res.status(400).json({ error: "userId must be a string" });
        return;
    }
    const rank = await redis.zrevrank(LEADERBOARD_KEY, userId);
    if (rank === null) {
        res.status(404).json({ error: "User not found on leaderboard", userId });
        return;
    }

    const score = await redis.zscore(LEADERBOARD_KEY, userId);
    res.json({ userId, rank: rank + 1, score: Number(score) });
}));

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
    console.log(`Quiz leaderboard API is running at http://localhost:${PORT}`);
});
