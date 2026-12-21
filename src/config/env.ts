import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Pol-CRM Enterprise"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "testing", "production"]).default("development"),
  NEXT_PUBLIC_API_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  NEXT_PUBLIC_ENABLE_REGISTRATION: z
    .enum(["true", "false"])
    .default("true")
    .transform((val) => val === "true"),
});

const serverEnvSchema = z.object({
  BACKEND_API_URL: z.string().url().default("http://127.0.0.1:8000"),
  AUTH_COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((val) =>
      val !== undefined ? val === "true" : process.env.NODE_ENV === "production"
    ),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  NEXT_PUBLIC_API_TIMEOUT_MS: process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
  NEXT_PUBLIC_ENABLE_REGISTRATION: process.env.NEXT_PUBLIC_ENABLE_REGISTRATION,
});

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables cannot be accessed on the client.");
  }
  return serverEnvSchema.parse({
    BACKEND_API_URL: process.env.BACKEND_API_URL,
    AUTH_COOKIE_SECURE: process.env.AUTH_COOKIE_SECURE,
  });
}
