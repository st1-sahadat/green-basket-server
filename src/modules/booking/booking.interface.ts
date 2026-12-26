import { Types } from "mongoose";

export interface IBooking {
    _id?: Types.ObjectId;
    productId: string;
    userId: string;
    quantity: number;
    createdAt?: Date;
    updatedAt?: Date;
}
