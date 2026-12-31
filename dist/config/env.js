import dotenv from 'dotenv';
dotenv.config();
const requiredEnvVars = [
    'DATABASE_URI',
    'SSLCOMMERZ_STORE_ID',
    'SSLCOMMERZ_STORE_PASS',
    'SSLCOMMERZ_STORE_IS_LIVE',
    'GEMINI_API_KEY',
    'GEMINI_AI_MODEL',
];
for (const key of requiredEnvVars) {
    if (!process.env[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
}
const stripTrailingSlash = (value) => value.replace(/\/+$/, '');
const env = {
    PORT: Number(process.env.PORT) || 5000,
    CLIENT_URL: stripTrailingSlash(process.env.CLIENT_URL || 'http://localhost:3000'),
    NEXT_PUBLIC_SERVER_URI: stripTrailingSlash(process.env.NEXT_PUBLIC_SERVER_URI || `http://localhost:${Number(process.env.PORT) || 5000}`),
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URI: process.env.DATABASE_URI,
    SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID,
    SSLCOMMERZ_STORE_PASS: process.env.SSLCOMMERZ_STORE_PASS,
    SSLCOMMERZ_STORE_IS_LIVE: process.env.SSLCOMMERZ_STORE_IS_LIVE,
    GEMINI_AI_MODEL: process.env.GEMINI_AI_MODEL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY
};
export default env;
