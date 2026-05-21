import express from 'express';
import dotenv from 'dotenv';
import User from './models/User.js';
import connectDB from './config/db.js';
import userRouter from './routes/User.js';
import redis from 'redis';

dotenv.config();

const app = express();

app.use(express.json());

const redis_url = process.env.REDIS_URL;

if (!redis_url) {
    console.error("REDIS_URL is not defined in the environment variables.");
    process.exit(1);
}

export const redisClient = redis.createClient({
    url: redis_url
});
await redisClient.connect().then(() => {
    console.log("Connected to Redis successfully.");
}).catch((err) => {
    console.error("Failed to connect to Redis:", err);
    process.exit(1);
});

app.use('/users', userRouter);

const PORT = process.env.PORT || 3000;

await connectDB().then(() => {
    app.listen(PORT, () => {
        console.log("Server is running on port " + PORT);
    });
});