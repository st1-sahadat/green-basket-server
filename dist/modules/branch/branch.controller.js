import { BranchService } from "./branch.service.js";
const getAllBranches = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            data: await BranchService.getAllBranches(),
        });
    }
    catch (error) {
        next(error);
    }
};
const createBranch = async (req, res, next) => {
    try {
        const result = await BranchService.createBranch(req.body);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const getBranchById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await BranchService.getBranchById(id);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
export const BranchController = {
    getAllBranches,
    createBranch,
    getBranchById,
};
