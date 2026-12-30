import { BranchController } from "./branch.controller.js";
import express from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";

const router = express.Router();

// Branch listings are public; creating a branch requires a valid JWT.
router.get('/', BranchController.getAllBranches);
router.post('/', verifyToken, BranchController.createBranch);
router.get('/:id', BranchController.getBranchById);

export const BranchRoutes = router;
