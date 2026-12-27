import mongoose from 'mongoose';
import env from './env.js';
import { Booking } from '../modules/booking/booking.model.js';
const syncBookingIndexes = async () => {
    // Remove cart documents left over from the old product-snapshot schema.
    await Booking.deleteMany({
        $or: [
            { productId: { $exists: false } },
            { userId: { $exists: false } },
            { productId: null },
            { userId: null },
        ],
    });
    // Drops stale indexes (e.g. id_1, storeCode_1) and creates the
    // compound unique index on { userId, productId }.
    await Booking.syncIndexes();
};
const connectDB = async () => {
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
};
export default connectDB;
