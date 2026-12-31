import express, { Application, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import router from './routes/index.js';
import globalErrorHandler from './middlewares/globalErrorHandler.js';
import env from './config/env.js';
import { ensureDBConnection } from './config/db.js';


const app: Application = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Express TypeScript API is running',
  });
});

// Connect lazily before API requests. On Vercel the app can be invoked as a
// serverless handler without `server.ts` having called `connectDB()`.
app.use('/api/v1', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDBConnection();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api/v1', router);

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

app.use(globalErrorHandler);
export default app;
