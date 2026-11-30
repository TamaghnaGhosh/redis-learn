import "dotenv/config";
import express from "express";
import Redis from "ioredis";
import mongoose from "mongoose";

const app = express();
app.use(express.json());

const redisUrl = process.env.REDIS_URL as string | undefined;
const redis = new Redis(redisUrl || "redis://localhost:6379");


app.post("/user/:id/json", async (req, res) => {
    const userId = req.params.id;
    const userProfile = req.body;
    await redis.set(`user:${userId}:json`, JSON.stringify(userProfile));
    res.json({ savedAs: "json"});
});

app.get("/user/:id/json", async (req, res) => {
    const userId = req.params.id;
    const userProfileJson = await redis.get(`user:${userId}:json`);
    res.json({ user: userProfileJson ? JSON.parse(userProfileJson) : null });
});

app.post("/user/:id/hash", async (req, res) => {
    const userId = req.params.id;
    const userProfile = req.body;
    await redis.hset(`user:${userId}:hash`, userProfile);
    res.json({ savedAs: "hash"});
});

app.get("/user/:id/hash", async (req, res) => {
    const userId = req.params.id;
    const userProfileHash = await redis.hgetall(`user:${userId}:hash`);
    res.json({ user: userProfileHash });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT}`);
});