import { PaymentController } from "./payment.controller.js";
import express, { NextFunction, Request, Response } from "express";
import SSLCommerzPayment from 'sslcommerz-lts';
import env from "../../config/env.js";

const paymentRouter = express.Router();

paymentRouter.get('/', PaymentController.getAllPayments);
paymentRouter.post('/', PaymentController.createPayment);

paymentRouter.get('/init', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const data = {
            total_amount: 100,
            currency: 'BDT',
            tran_id: 'REF123', // use unique tran_id for each api call
            success_url: `${env.CLIENT_URL}/success`,
            fail_url: `${env.CLIENT_URL}/fail`,
            cancel_url: `${env.CLIENT_URL}/cancel`,
            ipn_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/ipn`,
            shipping_method: 'Courier',
            product_name: 'Computer.',
            product_category: 'Electronic',
            product_profile: 'general',
            cus_name: 'Customer Name',
            cus_email: 'customer@example.com',
            cus_add1: 'Dhaka',
            cus_add2: 'Dhaka',
            cus_city: 'Dhaka',
            cus_state: 'Dhaka',
            cus_postcode: '1000',
            cus_country: 'Bangladesh',
            cus_phone: '01711111111',
            cus_fax: '01711111111',
            ship_name: 'Customer Name',
            ship_add1: 'Dhaka',
            ship_add2: 'Dhaka',
            ship_city: 'Dhaka',
            ship_state: 'Dhaka',
            ship_postcode: 1000,
            ship_country: 'Bangladesh',
        };
        const sslcz = new SSLCommerzPayment(
            env.SSLCOMMERZ_STORE_ID,
            env.SSLCOMMERZ_STORE_PASS,
            env.SSLCOMMERZ_STORE_IS_LIVE === "true"
        );

        const apiResponse = await sslcz.init(data);
        const GatewayPageURL = apiResponse.GatewayPageURL;
        if (!GatewayPageURL) {
            throw Object.assign(new Error('SSLCommerz did not return a GatewayPageURL'), { statusCode: 502 });
        }
        console.log('Redirecting to: ', GatewayPageURL);
        res.status(200).json({
            success: true,
            url: GatewayPageURL,
        });
    } catch (error) {
        next(error);
    }
});

paymentRouter.get('/:id', PaymentController.getPaymentById);

export const PaymentRoutes = paymentRouter;
