import mongoose, { Schema } from "mongoose";
import { IBranch } from "./branch.interface.js";

const branchSchema = new Schema<IBranch>({
    branchCode: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    district: {
        type: String,
        required: true
    },
    area: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
        required: true
    },
    // Store manager assigned to this store (references the Better Auth "user" collection).
    managerId: {
        type: String,
        trim: true,
        default: undefined
    }
}, {
    timestamps: true,
}
);

export const Branch = mongoose.model<IBranch>('Branch', branchSchema);
