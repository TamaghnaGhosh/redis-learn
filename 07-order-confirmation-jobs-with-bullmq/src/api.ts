import "dotenv/config";
import express from "express";
import { emailQueue } from "./queue.ts";

const app = express();
app.use(express.json());

app.post("/welcome-email", async (req, res) => {
  const job = await emailQueue.add(
    "welcome-email",
    {
      to: req.body.to,
      name: req.body.name || "Leaner",
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );
  res
    .status(200)
    .json({ message: "Welcome email job added to the queue", jobId: job.id });
});

const PORT =
  (globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  }).process?.env?.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port http://localhost:${PORT}`);
});
