import { z } from "zod";

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .regex(/^\d{10}$/, "Please enter a valid 10-digit phone number."),
  password: z.string().min(1, "Password is required."),
  remember_me: z.boolean().default(false),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
