import { PaymentController } from "./payment.controller.js";
import { PaymentService } from "./payment.service.js";
import express, { NextFunction, Request, Response } from "express";
import SSLCommerzPayment from 'sslcommerz-lts';
import env from "../../config/env.js";

const paymentRouter = express.Router();

const getSSLCz = ( ) => {
    const sslcz = new SSLCommerzPayment(
            env.SSLCOMMERZ_STORE_ID,
            env.SSLCOMMERZ_STORE_PASS,
            env.SSLCOMMERZ_STORE_IS_LIVE === "true",
        );
        return sslcz;
}

const initPaymentHandler = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const query = req.query as Record<string, unknown>;
        const bookingId = body.bookingId ?? query.bookingId;
        const result = await PaymentService.initPayment({ bookingId }, getSSLCz());
        res.status(200).json({
            success: true,
            data: result,
            url: result.url,
        });
    } catch (error) {
        next(error);
    }
};

paymentRouter.get('/', PaymentController.getAllPayments);
paymentRouter.post('/', PaymentController.createPayment);
paymentRouter.get('/init', initPaymentHandler);
paymentRouter.post('/init', initPaymentHandler);
paymentRouter.post('/success', PaymentController.completePayment);
paymentRouter.post('/failure', PaymentController.failurePayment);
paymentRouter.post('/cancel', PaymentController.cancelPayment);
paymentRouter.post('/ipn', PaymentController.ipnPayment);
paymentRouter.get('/:id', PaymentController.getPaymentById);

export const PaymentRoutes = paymentRouter;
