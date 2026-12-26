import { Types } from "mongoose";

export interface IBooking {
    _id: Types.ObjectId;
    id: string;
    name: string;
    slug: string;
    description: string;
    image: string;
    storeName: string;
    storeCode: string,
    category: string;
    subCategory: string;
    brand: string;
    unit: string;
    unitValue: number;
    price: number;
    discountPercent: number;
    discountPrice: number;
    currency: string;
    stock: number;
    availability: string;
    inStock: boolean;
    rating: number;
    totalReviews: number;
    sku: string;
    tags: string[];
    isFeatured: boolean;
}
