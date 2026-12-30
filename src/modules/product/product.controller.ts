import { NextFunction, Request, Response } from "express";
import { ProductService } from "./product.service.js";


const getAllProductes = async (req: Request, res: Response, next: NextFunction) =>{
    try {
        res.status(200).json({
            success: true,
            data: await ProductService.getAllProductes(),
        })
    }catch (error) {
        next(error);
    }
};


const createProduct = async (req: Request, res: Response, next: NextFunction) => {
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

const getProductById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;
        console.log(authHeader);
        
        if (authHeader !== "user logged in") {
            return res.status(401).send({ msg: 'Unauthorized' });
        }

        const { id } = req.params as { id: string };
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

const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params as { id: string };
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

const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params as { id: string };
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
