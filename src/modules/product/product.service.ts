import { Product } from "./product.model.js"

const getAllProductes = async () => {
    const products = await Product.find();
    return products;
};

const getProductById = async (id: string) =>{
    const products = await Product.findById(id);
    if (!products){
        throw new Error(`Branch with id ${id} not found.`);
    }
    return products;
}

export const ProductService = {
    getAllProductes,
    getProductById,
}