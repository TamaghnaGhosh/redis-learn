import { Job, Worker } from "bullmq";
import { connection } from "./queue.ts";

const worker = new Worker(
    "emails",
    async (job: Job) => {
        console.log("Processing email job...",job.id, job.name, job.data);
        await new Promise((resolve) => setTimeout(resolve, 1500));
        console.log("Email job completed", job.id, job.name, job.data);
    },
    { connection }
);

worker.on("completed", (job) => {
    console.log(`Job ${job.id} ${job.name} ${job.data} has completed!`);
});

worker.on("failed", (job, err) => {
    console.log(`Job ${job?.id} ${job?.name} ${job?.data} has failed with error: ${err.message}`);
});
