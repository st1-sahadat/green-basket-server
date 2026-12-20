import { BranchService } from "./branch.service.js";
const getAllBranches = (req, res) => {
    res.status(200).json({
        success: true,
        data: BranchService.getAllBranches(),
    });
};
export const BranchController = {
    getAllBranches,
};
