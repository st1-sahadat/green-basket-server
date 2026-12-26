
import express from "express";
import { ProductController } from "./product.controller.js";

const router = express.Router();

router.get('/', ProductController.getAllProductes);
router.post('/', ProductController.createProduct);
router.get('/:id', ProductController.getProductById);

export const ProductRoutes = router;