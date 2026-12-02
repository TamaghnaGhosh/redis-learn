import "dotenv/config";
import express from "express";
import Redis from "ioredis";


const app = express();
app.use(express.json());

const redisUrl = process.env.REDIS_URL as string | undefined;
const redis = new Redis(redisUrl || "redis://localhost:6379");

const QUEUE_NAME = "queue:emails";

app.post("/emails", async (req, res) => {
    const job = {
        to: req.body.to,
        subject: req.body.subject || "No subject",
        body: req.body.body || "No content",
        createdAt: new Date().toISOString(),
    }
    await redis.lpush(QUEUE_NAME, JSON.stringify(job));
    res.json({ queue: true, job });
});


app.get("/emails/process-one", async (req, res) => {
    const rawJob = await redis.rpop(QUEUE_NAME);
    if (!rawJob) {
        return res.json({ message: "No jobs in the queue" });
    }
    const job = JSON.parse(rawJob);
    // Simulate processing the job
    res.json({ message: "Email sent", job });
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT}`);
});