import { PaymentController } from "./payment.controller.js";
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
paymentRouter.get('/', PaymentController.getAllPayments);
paymentRouter.post('/', PaymentController.createPayment);
paymentRouter.get('/:id', PaymentController.getPaymentById);
paymentRouter.get('/init', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const data = {
            total_amount: totalAmount,
            currency: 'BDT',
            tran_id: `txn_${randomUUID()}`, // use unique tran_id for each api call
            success_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/success`,
            fail_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/failure`,
            cancel_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/cancel`,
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
        

        const apiResponse = await getSSLCz().init(data);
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
paymentRouter.post('/success', PaymentController.completePayment);
paymentRouter.post('/failure', PaymentController.failurePayment);
paymentRouter.post('/ipn', PaymentController.completePayment);

paymentRouter.post('/success', async(req, res) =>{
    console.log('success on server body', req.body);
    const { tran_id, val_id} = req.body;
    const validationData = {
        val_id
    }
    const validationRes = await getSSLCz().validate(validationData);
    console.log('after validation', validationRes);
    if(validationRes.status === 'VALID' || validationRes.status === 'VALIDATED'){
        //payment status update.
    }
    res.redirect(`${process.env.CLIENT_URL}/payment/success`)
})
export const PaymentRoutes = paymentRouter;
