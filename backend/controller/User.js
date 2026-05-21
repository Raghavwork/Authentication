import express from 'express';
import TryCatch from '../middlewares/TryCatch.js';
import {sanitize} from 'mongo-sanitizer';
import registerSchema from '../middlewares/Validation.js';
import { redisClient } from '../index.js';
import sendMail from '../config/sendMail.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { getVerifyEmailHtml } from '../config/html.js';
import User from '../models/User.js';

export const registerUser = TryCatch(async (req, res) => {
    const validationResult = registerSchema.safeParse(req.body);

    if (!validationResult.success) {
        return res.status(400).json({
            errors: validationResult.error.issues.map(err => err.message)
        });
    }
    const sanitizedData = sanitize(validationResult.data);

    const {name, email, password} = validationResult.data;

    const rateLimitKey = `register-rate-limit:${req.ip}:${email}`;

    if (await redisClient.exists(rateLimitKey)) {
        return res.status(429).json({ message: "Too many registration attempts. Please try again later." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const verifyKey = `verify:${verifyToken}`;

    const dataStore = {
        name,
        email,
        password: hashedPassword
    }

    await redisClient.set(verifyKey, JSON.stringify(dataStore), {EX: 300});
    const subject = "verify your email for account creation";
    const html = getVerifyEmailHtml({ email, token: verifyToken });

    await sendMail(email, subject, html);
    await redisClient.set(rateLimitKey, 60, { EX: 60 });

    res.json({
        message: "Verification email sent. Please check your inbox.",
    });
});

export const verifyUser = TryCatch(async (req, res) => {
    const { token } = req.params;

    if (!token) {
        return res.status(400).json({ message: "Verification token is required" });
    }

    const verifyKey = `verify:${token}`;
    const userData = await redisClient.get(verifyKey);

    if (!userData) {
        return res.status(400).json({ message: "Invalid or expired verification token" });
    }

    const { name, email, password } = JSON.parse(userData);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({ name, email, password });

    await redisClient.del(verifyKey);
    res.json({ 
        message: "Email verified successfully.",
        user: { _id: user._id, name: user.name, email: user.email }
     });
});