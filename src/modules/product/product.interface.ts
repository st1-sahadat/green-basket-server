import { Types } from "mongoose";

export interface IProduct {
    _id: Types.ObjectId;
    name: string;
    slug: string;
    description: string;
    image: string;
    storeName: string;
    /** Branch (store) that owns this product. Legacy rows may not have it. */
    branchId?: string;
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
