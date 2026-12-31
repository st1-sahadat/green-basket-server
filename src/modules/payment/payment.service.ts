import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import {
    createSSLCommerzClient as createSSLCommerzInstance,
    type SSLCommerzClient
} from "./sslcommerz.client.js";
import { Payment } from "./payment.model.js";
import { IPayment } from "./payment.interface.js";
import { Booking } from "../booking/booking.model.js";
import { IBooking } from "../booking/booking.interface.js";
import env from "../../config/env.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);

const asTrimmedString = (value: unknown): string =>
    typeof value === "string" ? value.trim() : "";

export const createSSLCommerzClient = (): SSLCommerzClient =>
    createSSLCommerzInstance(
        env.SSLCOMMERZ_STORE_ID,
        env.SSLCOMMERZ_STORE_PASS,
        env.SSLCOMMERZ_STORE_IS_LIVE === "true"
    );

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

const getBookingDisplayItems = (booking: IBooking) => {
    if (Array.isArray(booking.items) && booking.items.length > 0) {
        return booking.items;
    }
    if (booking.productId) {
        return [
            {
                productId: booking.productId,
                quantity: booking.quantity ?? 1,
                unitPrice: 0,
                lineTotal: 0
            }
        ];
    }
    return [];
};

const findBooking = async (identifier: string) => {
    const value = identifier.trim();
    if (!value) return null;
    if (isValidId(value)) {
        const byId = await Booking.findById(value);
        if (byId) return byId;
    }
    return Booking.findOne({ orderId: value });
};

const resolveCallbackBooking = async (payload: Record<string, unknown>) => {
    const tranId = asTrimmedString(payload.tran_id);
    const valueA = asTrimmedString(payload.value_a);
    const valueB = asTrimmedString(payload.value_b);

    let payment = null;
    if (tranId) {
        payment = await Payment.findOne({ transactionId: tranId });
    }

    const identifiers = [payment?.bookingId, valueA, valueB].filter(
        (value): value is string => Boolean(value)
    );

    let booking: IBooking | null = null;
    for (const identifier of identifiers) {
        booking = await findBooking(identifier);
        if (booking) break;
    }

    return { payment, booking, tranId };
};

const initPayment = async (
    payload: { bookingId?: unknown },
    sslcz: SSLCommerzClient = createSSLCommerzClient()
) => {
    const bookingId = asTrimmedString(payload.bookingId);
    if (!bookingId) {
        throw createHttpError(400, "bookingId is required.");
    }

    const booking = await findBooking(bookingId);
    if (!booking) {
        throw createHttpError(404, `Booking with id ${bookingId} not found.`);
    }
    if (booking.paymentStatus === "paid") {
        throw createHttpError(409, "This booking is already paid.");
    }
    if (booking.paymentMethod === "cod") {
        throw createHttpError(400, "This booking is set to cash on delivery.");
    }

    const items = getBookingDisplayItems(booking);
    if (items.length === 0) {
        throw createHttpError(400, "Booking has no items.");
    }

    const amount = Number(booking.totalAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
        throw createHttpError(400, "Booking total amount is invalid.");
    }

    const currency = booking.currency || "BDT";
    const tranId = `txn_${randomUUID().replace(/-/g, "")}`;
    const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const productName =
        items
            .map((item) => item.name)
            .filter((name): name is string => Boolean(name))
            .join(", ")
            .slice(0, 250) || "GreenBasket Order";

    const payment = await Payment.create({
        bookingId: String(booking._id),
        provider: "sslcommerz",
        transactionId: tranId,
        paymentValidationId: "",
        status: "initiated",
        amount: {
            amountMinor: Math.round(amount * 100),
            currency
        },
        userId: booking.userId,
        productId: booking.productId || items[0]?.productId,
        phone: booking.phone,
        isActive: true
    });

    const data = {
        total_amount: amount,
        currency,
        tran_id: tranId,
        success_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/success`,
        fail_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/failure`,
        cancel_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/cancel`,
        ipn_url: `${env.NEXT_PUBLIC_SERVER_URI}/api/v1/payments/ipn`,
        shipping_method: "Courier",
        num_of_item: totalQuantity,
        product_name: productName,
        product_category: "Grocery",
        product_profile: "general",
        cus_name: booking.customerName || "Customer",
        cus_email: booking.email || "customer@example.com",
        cus_add1: booking.address || "Dhaka",
        cus_add2: booking.area || booking.address || "Dhaka",
        cus_city: booking.city || "Dhaka",
        cus_state: booking.city || "Dhaka",
        cus_postcode: booking.postalCode || "1000",
        cus_country: "Bangladesh",
        cus_phone: booking.phone || "01711111111",
        cus_fax: booking.phone || "01711111111",
        ship_name: booking.customerName || "Customer",
        ship_add1: booking.address || "Dhaka",
        ship_add2: booking.area || booking.address || "Dhaka",
        ship_city: booking.city || "Dhaka",
        ship_state: booking.city || "Dhaka",
        ship_postcode: booking.postalCode || "1000",
        ship_country: "Bangladesh",
        value_a: String(booking._id),
        value_b: booking.orderId
    };

    try {
        const apiResponse = await sslcz.init(data);
        const gatewayPageURL = apiResponse.GatewayPageURL;
        if (!gatewayPageURL) {
            await Payment.findByIdAndUpdate(payment._id, {
                $set: { status: "failed" }
            });
            throw createHttpError(502, "SSLCommerz did not return a GatewayPageURL.");
        }

        await Booking.findByIdAndUpdate(booking._id, {
            $set: {
                "payment.provider": "sslcommerz",
                "payment.transactionId": tranId,
                "payment.status": "initiated"
            }
        });

        return {
            url: gatewayPageURL,
            transactionId: tranId,
            paymentId: String(payment._id),
            bookingId: String(booking._id),
            orderId: booking.orderId
        };
    } catch (error) {
        await Payment.findByIdAndUpdate(payment._id, {
            $set: { status: "failed" }
        }).catch(() => undefined);
        throw error;
    }
};

const completePayment = async (payload: Record<string, unknown>) => {
    const tranId = asTrimmedString(payload.tran_id);
    const valId = asTrimmedString(payload.val_id);

    if (!tranId || !valId) {
        throw createHttpError(400, "tran_id and val_id are required.");
    }

    const validation = await createSSLCommerzClient().validate({ val_id: valId });
    const validationStatus = String(validation.status || "").toUpperCase();

    if (validationStatus !== "VALID" && validationStatus !== "VALIDATED") {
        throw createHttpError(400, `Payment validation failed (${validation.status || "unknown"}).`);
    }
    if (validation.tran_id && String(validation.tran_id) !== tranId) {
        throw createHttpError(400, "Transaction id does not match the validated payment.");
    }

    const { payment: existingPayment, booking } = await resolveCallbackBooking(payload);
    if (!booking) {
        throw createHttpError(404, "Booking not found for this payment.");
    }

    const bookingTotal = Number(booking.totalAmount);
    const validatedAmount = Number(validation.amount);
    if (
        Number.isFinite(validatedAmount) &&
        validatedAmount > 0 &&
        Number.isFinite(bookingTotal) &&
        validatedAmount + 0.01 < bookingTotal
    ) {
        throw createHttpError(400, "Paid amount does not match the booking total.");
    }

    const amount = Number.isFinite(validatedAmount) && validatedAmount > 0
        ? validatedAmount
        : bookingTotal;
    const currency = String(validation.currency || booking.currency || "BDT");

    const paymentData = {
        bookingId: String(booking._id),
        provider: "sslcommerz",
        transactionId: tranId,
        paymentValidationId: valId,
        status: "paid",
        amount: {
            amountMinor: Math.round(amount * 100),
            currency
        },
        userId: booking.userId,
        productId: booking.productId || booking.items?.[0]?.productId || "",
        phone: booking.phone || "",
        isActive: true
    };

    let payment;
    if (existingPayment) {
        payment = await Payment.findByIdAndUpdate(
            existingPayment._id,
            { $set: paymentData },
            { returnDocument: "after", runValidators: true }
        );
    } else {
        payment = await Payment.create(paymentData);
    }
    if (!payment) {
        throw createHttpError(500, "Could not save payment information.");
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
        booking._id,
        {
            $set: {
                paymentStatus: "paid",
                "payment.provider": "sslcommerz",
                "payment.transactionId": tranId,
                "payment.validationId": valId,
                "payment.status": "paid",
                "payment.amount": amount,
                "payment.currency": currency,
                "payment.bankTransactionId": String(
                    validation.bank_tran_id ?? payload.bank_tran_id ?? ""
                ),
                "payment.cardType": String(validation.card_type ?? payload.card_type ?? ""),
                "payment.paidAt": new Date(),
                "payment.paymentId": String(payment._id)
            }
        },
        { returnDocument: "after", runValidators: true }
    );

    return { booking: updatedBooking ?? booking, payment };
};

const markPaymentFailed = async (
    payload: Record<string, unknown>,
    targetStatus: "failed" | "cancelled"
) => {
    const { payment, booking, tranId } = await resolveCallbackBooking(payload);

    if (payment) {
        await Payment.findByIdAndUpdate(payment._id, {
            $set: { status: targetStatus }
        });
    }

    if (!booking) {
        return { booking: null, payment };
    }

    if (booking.paymentStatus !== "paid") {
        const update: Record<string, unknown> = {
            paymentStatus: targetStatus,
            "payment.status": targetStatus
        };
        if (tranId) {
            update["payment.transactionId"] = tranId;
        }
        await Booking.findByIdAndUpdate(booking._id, { $set: update });
    }

    return { booking, payment };
};

const failurePayment = async (payload: Record<string, unknown>) =>
    markPaymentFailed(payload, "failed");

const cancelPayment = async (payload: Record<string, unknown>) =>
    markPaymentFailed(payload, "cancelled");

export const PaymentService = {
    getAllPaymentes,
    createPayment,
    getPaymentById,
    initPayment,
    completePayment,
    failurePayment,
    cancelPayment,
};
