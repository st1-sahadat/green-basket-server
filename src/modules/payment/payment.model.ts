import mongoose, { Schema } from "mongoose";

const paymentSchema = new Schema(
    {
        provider: {
            type: String,
            required: true
        },
        providerTransactionId: {
            type: String,
            required: true
        },
        paymentValidationId: {
            type: String,
            required: true
        },
        status: {
            type: String,
            required: true
        },
        amount: {
            amountMinor: {
                type: Number,
                required: true
            },
            currency: {
                type: String,
                required: true
            }
        },
        productId: {
            type: String,
            required: true
        },
        userId: {
            type: String,
            required: true
        },
        phone: {
            type: String,
            required: true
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

export const Payment = mongoose.model('Payment', paymentSchema);