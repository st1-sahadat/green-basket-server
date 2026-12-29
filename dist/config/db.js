import mongoose from 'mongoose';
import env from './env.js';
import { Booking } from '../modules/booking/booking.model.js';
const syncBookingIndexes = async () => {
    // Keep existing bookings/orders intact and only sync schema indexes
    // (drops the old unique { userId, productId } cart index).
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
