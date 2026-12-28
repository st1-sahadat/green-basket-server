import { NextFunction, Request, Response } from "express";
import { PaymentService } from "./payment.service.js";

const getAllPayments = async (req: Request, res: Response, next: NextFunction) => {
    try {
        res.status(200).json({
            success: true,
            data: await PaymentService.getAllPaymentes(),
        });
    }
    catch (error) {
        next(error);
    }
};

const createPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await PaymentService.createPayment(req.body);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};

const getPaymentById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params as {id : string};
        const result = await PaymentService.getPaymentById(id);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};


export const PaymentController = {
    getAllPayments,
    createPayment,
    getPaymentById,
};
