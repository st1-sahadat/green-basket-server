import mongoose, { Schema } from "mongoose";
import { IProduct } from "./product.interface.js";

const productSchema = new Schema<IProduct>({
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
    // Branch that owns this product. Optional so legacy products stay valid.
    branchId: {
        type: String,
        trim: true,
        index: true,
        default: undefined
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
export const Product = mongoose.model<IProduct>('Product', productSchema);