import {z} from 'zod';

const registerSchema = z.object({
    name: z.string().min(3, "Name is required"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(3, "Password must be at least 3 characters long")
});

export default registerSchema;