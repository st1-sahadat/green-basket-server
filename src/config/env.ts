import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URI: string;
  SSLCOMMERZ_STORE_ID: string;
  SSLCOMMERZ_STORE_PASS: string;
  SSLCOMMERZ_STORE_IS_LIVE: string;
}


const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV as string,
  DATABASE_URI: process.env.DATABASE_URI as string,
  SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID as string,
  SSLCOMMERZ_STORE_PASS: process.env.SSLCOMMERZ_STORE_PASS as string,
  SSLCOMMERZ_STORE_IS_LIVE: process.env.SSLCOMMERZ_STORE_IS_LIVE as string,
};
export default env;