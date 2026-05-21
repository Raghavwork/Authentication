import express from 'express';
import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: 'Authentication',
        });
        console.log("Database connected successfully");
    } catch (error) {
        console.error(`Error connecting to database: ${error.message}`);
        process.exit(1); // stop the server if DB connection fails
    }
}

export default connectDB;