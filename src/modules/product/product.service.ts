import { Types } from "mongoose";
import { IProduct } from "./product.interface.js";
import { Product } from "./product.model.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);

const getAllProductes = async () => {
    // Newest uploaded products first. Sorting by _id works even for legacy rows
    // because MongoDB ObjectIds embed their creation timestamp.
    const products = await Product.find().sort({ _id: -1 });
    return products;
};

const createProduct = async (payload: IProduct) => {
    const existingProduct = await Product.findOne({ sku: payload.sku });
    if (existingProduct) {
        throw createHttpError(409, `Product with SKU ${payload.sku} already exists.`);
    }
    const product = await Product.create(payload);
    return product;
};

const getProductById = async (id: string) => {
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid product id.");
    }
    const product = await Product.findById(id);
    if (!product) {
        throw createHttpError(404, `Product with id ${id} not found.`);
    }
    return product;
};

const updateProduct = async (id: string, payload: Partial<Omit<IProduct, "_id">>) => {
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid product id.");
    }
    const product = await Product.findByIdAndUpdate(
        id,
        { $set: payload },
        { returnDocument: "after", runValidators: true }
    );
    if (!product) {
        throw createHttpError(404, `Product with id ${id} not found.`);
    }
    return product;
};

const deleteProduct = async (id: string) => {
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid product id.");
    }
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
        throw createHttpError(404, `Product with id ${id} not found.`);
    }
    return product;
};

export const ProductService = {
    getAllProductes,
    createProduct,
    getProductById,
    updateProduct,
    deleteProduct,
};
