import { Types } from "mongoose";

export interface IPayment {
  _id?: Types.ObjectId;
  bookingId: string;
  provider: string;
  transactionId: string;
  paymentValidationId?: string;
  status: string;
  amount: { amountMinor: number; currency: string };
  userId: string;
  productId?: string;
  phone?: string;
  isDefault?: boolean;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
