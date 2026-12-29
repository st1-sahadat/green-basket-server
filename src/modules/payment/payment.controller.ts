import { NextFunction, Request, Response } from "express";
import { PaymentService } from "./payment.service.js";
import env from "../../config/env.js";

const getCallbackBookingId = (body: unknown): string => {
    if (!body || typeof body !== "object") return "";
    const record = body as Record<string, unknown>;
    return typeof record.value_a === "string" ? record.value_a : "";
};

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
        const { id } = req.params as { id: string };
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

const completePayment = async (req: Request, res: Response) => {
    const fallbackBookingId = getCallbackBookingId(req.body);
    try {
        const result = await PaymentService.completePayment(req.body);
        const bookingId = String(result.booking._id);
        res.redirect(
            `${env.CLIENT_URL}/payment/success?bookingId=${encodeURIComponent(bookingId)}`
        );
    } catch (error) {
        const message = error instanceof Error ? error.message : "Payment failed";
        const query = new URLSearchParams();
        if (fallbackBookingId) query.set("bookingId", fallbackBookingId);
        query.set("reason", message);
        res.redirect(`${env.CLIENT_URL}/payment/fail?${query.toString()}`);
    }
};

const failurePayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await PaymentService.failurePayment(req.body);
        const bookingId = result.booking?._id ? String(result.booking._id) : getCallbackBookingId(req.body);
        const query = bookingId ? `?bookingId=${encodeURIComponent(bookingId)}` : "";
        res.redirect(`${env.CLIENT_URL}/payment/fail${query}`);
    } catch (error) {
        next(error);
    }
};

const cancelPayment = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await PaymentService.cancelPayment(req.body);
        const bookingId = result.booking?._id ? String(result.booking._id) : getCallbackBookingId(req.body);
        const query = bookingId ? `?bookingId=${encodeURIComponent(bookingId)}` : "";
        res.redirect(`${env.CLIENT_URL}/payment/cancel${query}`);
    } catch (error) {
        next(error);
    }
};

const ipnPayment = async (req: Request, res: Response) => {
    try {
        const result = await PaymentService.completePayment(req.body);
        res.status(200).json({
            success: true,
            message: "IPN processed successfully.",
            bookingId: result.booking._id,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "IPN processing failed";
        res.status(400).json({
            success: false,
            message,
        });
    }
};

export const PaymentController = {
    getAllPayments,
    createPayment,
    getPaymentById,
    completePayment,
    failurePayment,
    cancelPayment,
    ipnPayment,
};
