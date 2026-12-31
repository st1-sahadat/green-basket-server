import { ProductService } from "./product.service.js";
const getAllProductes = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            data: await ProductService.getAllProductes(),
        });
    }
    catch (error) {
        next(error);
    }
};
const createProduct = async (req, res, next) => {
    try {
        const result = await ProductService.createProduct(req.body);
        res.status(201).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const getProductById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await ProductService.getProductById(id);
        return res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        return next(error);
    }
};
const updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await ProductService.updateProduct(id, req.body);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await ProductService.deleteProduct(id);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
export const ProductController = {
    getAllProductes,
    createProduct,
    getProductById,
    updateProduct,
    deleteProduct,
};
