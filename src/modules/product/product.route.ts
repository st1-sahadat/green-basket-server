
import express from "express";
import { ProductController } from "./product.controller.js";
import { verifyToken } from "../../middlewares/verifyToken.js";

const router = express.Router();

// Product browsing is public; writes require a valid JWT.
router.get('/', ProductController.getAllProductes);
router.get('/:id', ProductController.getProductById);
router.post('/', verifyToken, ProductController.createProduct);
router.patch('/:id', verifyToken, ProductController.updateProduct);
router.put('/:id', verifyToken, ProductController.updateProduct);
router.delete('/:id', verifyToken, ProductController.deleteProduct);

export const ProductRoutes = router;
