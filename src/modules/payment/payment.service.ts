import { Payment } from "../payment/payment.model.js";
import { IPayment } from "./payment.interface.js";

const getAllPaymentes = async () => {
    const paymentes = await Payment.find();
    return paymentes;
};

const createPayment = async (payload: IPayment) =>{
    const existingPayment = await Payment.findOne({ transactionId: payload.transactionId });
    if (existingPayment) {
        throw new Error(`Payment with code ${payload.transactionId} already exists.`);
    }
    const payment = await Payment.create(payload);
    return payment;
}

const getPaymentById = async (id: string) =>{
    const payment = await Payment.findById(id);
    if (!payment){
        throw new Error(`Payment with id ${id} not found.`);
    }
    return payment;
}

export const PaymentService = {
    getAllPaymentes,
    createPayment,
    getPaymentById,
}