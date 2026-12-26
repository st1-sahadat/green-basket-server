import { IProduct } from "./product.interface.js";
import { Product } from "./product.model.js"

const getAllProductes = async () => {
    const products = await Product.find();
    return products;
};


const createProduct = async (payload: IProduct) =>{
    const existingBranch = await Product.findOne({ branchCode: payload.sku });
    if (existingBranch) {
        throw new Error(`Branch with code ${payload.sku} already exists.`);
    }
    const branch = await Product.create(payload);
    return branch;
}

const getProductById = async (id: string) =>{
    const products = await Product.findById(id);
    if (!products){
        throw new Error(`Branch with id ${id} not found.`);
    }
    return products;
}

export const ProductService = {
    getAllProductes,
    createProduct,
    getProductById,
}