import { BranchController } from "./branch.controller.js";
import express from "express";
const router = express.Router();
router.get('/', BranchController.getAllBranches);
export const BranchRoutes = router;
