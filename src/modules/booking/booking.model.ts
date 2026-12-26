import mongoose, { Schema } from "mongoose";
import { IBooking } from "./booking.interface.js";

const productSchema = new Schema<IBooking>({
    id: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    slug: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: true
    },
    storeName: {
        type: String,
        required: true
    },
    storeCode: {
        type: String,
        required: true,
        unique: true
    },
    category: {
        type: String,
        required: true
    },
    subCategory: {
        type: String,
        required: true
    },
    brand: {
        type: String,
        required: true
    },
    unit: {
        type: String,
        required: true
    },
    unitValue: {
        type: Number,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    discountPercent: {
        type: Number,
        required: true
    },
    discountPrice: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        required: true
    },
    stock: {
        type: Number,
        required: true
    },
    availability: {
        type: String,
        required: true
    },
    inStock: {
        type: Boolean,
        required: true
    },
    rating: {
        type: Number,
        required: true
    },
    totalReviews: {
        type: Number,
        required: true
    },
    sku: {
        type: String,
        required: true
    },
    tags: {
        type: [String],
        required: true
    },
    isFeatured: {
        type: Boolean,
        required: true
    }
})
export const Booking = mongoose.model<IBooking>('Booking', productSchema);