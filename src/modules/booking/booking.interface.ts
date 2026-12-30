import { Types } from "mongoose";

export type BookingPaymentStatus = "pending" | "paid" | "failed" | "cancelled";

export const ORDER_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "ready for delivery",
    "out for delivery",
    "delivered",
    "cancelled"
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IBookingItem {
    productId: string;
    name?: string;
    image?: string;
    slug?: string;
    storeName?: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface IBookingPayment {
    provider?: string;
    transactionId?: string;
    validationId?: string;
    status?: string;
    amount?: number;
    currency?: string;
    bankTransactionId?: string;
    cardType?: string;
    paidAt?: Date;
    paymentId?: string;
}

export interface IBooking {
    _id?: Types.ObjectId;
    orderId: string;
    userId: string;
    productId?: string;
    quantity?: number;
    items: IBookingItem[];
    customerName?: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    area?: string;
    postalCode?: string;
    note?: string;
    paymentMethod: string;
    paymentStatus: BookingPaymentStatus;
    orderStatus?: OrderStatus;
    totalAmount: number;
    currency: string;
    payment?: IBookingPayment;
    createdAt?: Date;
    updatedAt?: Date;
}
