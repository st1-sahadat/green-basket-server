import mongoose from "mongoose";
import env from "./env.js";
import { Booking } from "../modules/booking/booking.model.js";
const syncBookingIndexes = async () => {
    // Keep existing bookings/orders intact and only sync schema indexes
    // (drops the old unique { userId, productId } cart index).
    await Booking.syncIndexes();
};
let connectPromise = null;
const connectDB = async () => {
    if (mongoose.connection.readyState === 1)
        return;
    if (connectPromise)
        return connectPromise;
    connectPromise = (async () => {
        try {
            await mongoose.connect(env.DATABASE_URI, {
                dbName: 'green-basket',
            });
            await syncBookingIndexes();
            console.log('MongoDB connected successfully');
        }
        catch (error) {
            console.error('MongoDB connection failed:', error);
            throw error;
        }
        finally {
            connectPromise = null;
        }
    })();
    return connectPromise;
};
/**
 * Ensures MongoDB is connected before handling a request.
 * Required on serverless platforms (Vercel) where `server.ts` / `app.listen`
 * is not the entrypoint, so `connectDB()` may never be called at startup.
 */
export const ensureDBConnection = async () => {
    if (mongoose.connection.readyState === 1)
        return;
    await connectDB();
};
export default connectDB;
