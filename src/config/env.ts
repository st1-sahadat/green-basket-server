import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  CLIENT_URL: string;
  NEXT_PUBLIC_SERVER_URI: string;
  NODE_ENV: string;
  DATABASE_URI: string;
  SSLCOMMERZ_STORE_ID: string;
  SSLCOMMERZ_STORE_PASS: string;
  SSLCOMMERZ_STORE_IS_LIVE: string;
  GEMINI_API_KEY: string;
  GEMINI_AI_MODEL: string
}

const requiredEnvVars = [
  'DATABASE_URI',
  'SSLCOMMERZ_STORE_ID',
  'SSLCOMMERZ_STORE_PASS',
  'SSLCOMMERZ_STORE_IS_LIVE',
  'GEMINI_API_KEY',
  'GEMINI_AI_MODEL',
] as const;

for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 5000,
  CLIENT_URL: stripTrailingSlash(process.env.CLIENT_URL || 'http://localhost:3000'),
  NEXT_PUBLIC_SERVER_URI: stripTrailingSlash(
    process.env.NEXT_PUBLIC_SERVER_URI || `http://localhost:${Number(process.env.PORT) || 5000}`,
  ),
  NODE_ENV: process.env.NODE_ENV as string,
  DATABASE_URI: process.env.DATABASE_URI as string,
  SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID as string,
  SSLCOMMERZ_STORE_PASS: process.env.SSLCOMMERZ_STORE_PASS as string,
  SSLCOMMERZ_STORE_IS_LIVE: process.env.SSLCOMMERZ_STORE_IS_LIVE as string,
  GEMINI_AI_MODEL : process.env.GEMINI_AI_MODEL as string,
  GEMINI_API_KEY : process.env.GEMINI_API_KEY as string
};

export default env;
