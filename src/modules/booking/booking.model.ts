import mongoose, { Schema } from "mongoose";
import { IBooking } from "./booking.interface.js";

const bookingSchema = new Schema<IBooking>(
    {
        productId: {
            type: String,
            required: true,
            trim: true
        },
        userId: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ userId: 1, productId: 1 }, { unique: true });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
