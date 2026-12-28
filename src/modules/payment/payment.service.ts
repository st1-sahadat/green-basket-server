import { Types } from "mongoose";
import { Payment } from "../payment/payment.model.js";
import { IPayment } from "./payment.interface.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);

const getAllPaymentes = async () => {
    const paymentes = await Payment.find();
    return paymentes;
};

const createPayment = async (payload: IPayment) => {
    const existingPayment = await Payment.findOne({ transactionId: payload.transactionId });
    if (existingPayment) {
        throw createHttpError(409, `Payment with code ${payload.transactionId} already exists.`);
    }
    const payment = await Payment.create(payload);
    return payment;
};

const getPaymentById = async (id: string) => {
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid payment id.");
    }
    const payment = await Payment.findById(id);
    if (!payment) {
        throw createHttpError(404, `Payment with id ${id} not found.`);
    }
    return payment;
};

export const PaymentService = {
    getAllPaymentes,
    createPayment,
    getPaymentById,
};
