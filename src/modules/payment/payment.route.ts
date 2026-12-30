import { PaymentController } from "./payment.controller.js";
import { PaymentService } from "./payment.service.js";
import express, { NextFunction, Request, Response } from "express";
import SSLCommerzPayment from 'sslcommerz-lts';
import env from "../../config/env.js";
import { verifyToken } from "../../middlewares/verifyToken.js";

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

// Payment creation/listing requires a valid JWT.
paymentRouter.get('/', verifyToken, PaymentController.getAllPayments);
paymentRouter.post('/', verifyToken, PaymentController.createPayment);
paymentRouter.get('/init', verifyToken, initPaymentHandler);
paymentRouter.post('/init', verifyToken, initPaymentHandler);

// SSLCommerz callbacks/webhooks cannot send a JWT, so they stay public.
paymentRouter.post('/success', PaymentController.completePayment);
paymentRouter.post('/failure', PaymentController.failurePayment);
paymentRouter.post('/cancel', PaymentController.cancelPayment);
paymentRouter.post('/ipn', PaymentController.ipnPayment);

paymentRouter.get('/:id', verifyToken, PaymentController.getPaymentById);

export const PaymentRoutes = paymentRouter;
