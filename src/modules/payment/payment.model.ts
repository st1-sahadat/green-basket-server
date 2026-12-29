import mongoose, { Schema } from "mongoose";
import { IPayment } from "./payment.interface.js";

const paymentSchema = new Schema<IPayment>(
    {
        bookingId: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        provider: {
            type: String,
            required: true,
            default: "sslcommerz"
        },
        transactionId: {
            type: String,
            required: true,
            index: true
        },
        paymentValidationId: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            required: true,
            default: "initiated"
        },
        amount: {
            amountMinor: {
                type: Number,
                required: true
            },
            currency: {
                type: String,
                required: true,
                default: "BDT"
            }
        },
        productId: {
            type: String
        },
        userId: {
            type: String,
            required: true
        },
        phone: {
            type: String
        },
        isDefault: {
            type: Boolean,
            default: false
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true,
    }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
