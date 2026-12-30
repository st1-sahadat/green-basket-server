import mongoose, { Schema } from "mongoose";
import { IBooking, IBookingItem, IBookingPayment } from "./booking.interface.js";

const bookingItemSchema = new Schema<IBookingItem>(
    {
        productId: {
            type: String,
            required: true,
            trim: true
        },
        name: { type: String, trim: true },
        image: { type: String },
        slug: { type: String },
        storeName: { type: String },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
        lineTotal: { type: Number, required: true, min: 0 }
    },
    { _id: false }
);

const bookingPaymentSchema = new Schema<IBookingPayment>(
    {
        provider: { type: String },
        transactionId: { type: String },
        validationId: { type: String },
        status: { type: String },
        amount: { type: Number },
        currency: { type: String },
        bankTransactionId: { type: String },
        cardType: { type: String },
        paidAt: { type: Date },
        paymentId: { type: String }
    },
    { _id: false }
);

const bookingSchema = new Schema<IBooking>(
    {
        orderId: {
            type: String,
            required: true,
            trim: true
        },
        // Kept for backwards compatibility with the old single-product cart API.
        productId: {
            type: String,
            trim: true
        },
        userId: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: Number,
            min: 1
        },
        items: {
            type: [bookingItemSchema],
            default: []
        },
        customerName: { type: String, trim: true },
        phone: { type: String, trim: true },
        email: { type: String, trim: true },
        address: { type: String, trim: true },
        city: { type: String, trim: true },
        area: { type: String, trim: true },
        postalCode: { type: String, trim: true },
        note: { type: String, trim: true },
        paymentMethod: {
            type: String,
            default: "sslcommerz"
        },
        paymentStatus: {
            type: String,
            enum: ["pending", "paid", "failed", "cancelled"],
            default: "pending"
        },
        orderStatus: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "processing",
                "ready for delivery",
                "out for delivery",
                "delivered",
                "cancelled"
            ],
            default: "pending"
        },
        totalAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        currency: {
            type: String,
            default: "BDT"
        },
        payment: {
            type: bookingPaymentSchema,
            default: {}
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ orderId: 1 }, { unique: true, sparse: true });
bookingSchema.index({ userId: 1, createdAt: -1 });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
