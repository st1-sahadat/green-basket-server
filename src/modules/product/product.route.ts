
import express from "express";
import { ProductController } from "./product.controller.js";
import { verifyToken } from "../../middlewares/verifyToken.js";

const router = express.Router();

router.get('/', ProductController.getAllProductes);
router.post('/', ProductController.createProduct);
router.get('/:id',  ProductController.getProductById);
router.patch('/:id', ProductController.updateProduct);
router.put('/:id', ProductController.updateProduct);
router.delete('/:id', ProductController.deleteProduct);

export const ProductRoutes = router;
