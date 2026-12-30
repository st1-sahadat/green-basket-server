import type { NextFunction, Request, Response } from "express";
import { DashboardService } from "./dashboard.service.js";

const getUserId = (req: Request): string => {
    if (!req.authUser) {
        const error = new Error("Authentication required.") as Error & {
            statusCode: number;
        };
        error.statusCode = 401;
        throw error;
    }
    return req.authUser.id;
};

const getIdParam = (req: Request): string => {
    const value = req.params.id;
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};

export const DashboardController = {
    getProfile: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getProfile(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    updateProfile: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.updateProfile(getUserId(req), req.body ?? {})
            });
        } catch (error) {
            next(error);
        }
    },

    getAdminStats: async (_req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getAdminStats()
            });
        } catch (error) {
            next(error);
        }
    },

    getStoreManagers: async (_req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getStoreManagers()
            });
        } catch (error) {
            next(error);
        }
    },

    setManagerActive: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.setManagerActive(
                    getIdParam(req),
                    req.body?.isActive
                )
            });
        } catch (error) {
            next(error);
        }
    },

    getBranches: async (_req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getBranches()
            });
        } catch (error) {
            next(error);
        }
    },

    assignManagerStore: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.assignManagerStore(
                    getIdParam(req),
                    req.body?.branchId
                )
            });
        } catch (error) {
            next(error);
        }
    },

    getTransactions: async (req: Request, res: Response, next: NextFunction) => {
        try {
            const status =
                typeof req.query.status === "string" ? req.query.status : undefined;
            res.status(200).json({
                success: true,
                data: await DashboardService.getTransactions(status)
            });
        } catch (error) {
            next(error);
        }
    },

    getManagerStats: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getManagerStats(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    getManagerProducts: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getManagerProducts(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    createManagerProduct: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(201).json({
                success: true,
                data: await DashboardService.createManagerProduct(
                    getUserId(req),
                    req.body ?? {}
                )
            });
        } catch (error) {
            next(error);
        }
    },

    updateManagerProduct: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.updateManagerProduct(
                    getUserId(req),
                    getIdParam(req),
                    req.body ?? {}
                )
            });
        } catch (error) {
            next(error);
        }
    },

    deleteManagerProduct: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.deleteManagerProduct(
                    getUserId(req),
                    getIdParam(req)
                )
            });
        } catch (error) {
            next(error);
        }
    },

    getManagerOrders: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getManagerOrders(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    updateManagerOrderStatus: async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.updateManagerOrderStatus(
                    getUserId(req),
                    getIdParam(req),
                    req.body?.orderStatus
                )
            });
        } catch (error) {
            next(error);
        }
    },

    getCustomerStats: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getCustomerStats(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    getCustomerOrders: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.getCustomerOrders(getUserId(req))
            });
        } catch (error) {
            next(error);
        }
    },

    cancelCustomerOrder: async (req: Request, res: Response, next: NextFunction) => {
        try {
            res.status(200).json({
                success: true,
                data: await DashboardService.cancelCustomerOrder(
                    getUserId(req),
                    getIdParam(req)
                )
            });
        } catch (error) {
            next(error);
        }
    }
};
