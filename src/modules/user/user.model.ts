import mongoose, { Schema, Types } from "mongoose";

export type AppRole = "admin" | "store-manager" | "customer";

/**
 * Read/update model for the Better Auth "user" collection.
 * Fields mirror what the Better Auth MongoDB adapter writes.
 */
export interface IAppUser {
    _id: Types.ObjectId | string;
    name?: string;
    email: string;
    emailVerified?: boolean;
    image?: string;
    role?: string;
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const appUserSchema = new Schema<IAppUser>(
    {
        name: { type: String, trim: true },
        email: { type: String, required: true, trim: true },
        emailVerified: { type: Boolean, default: false },
        image: { type: String },
        role: { type: String, default: "normal-user" },
        isActive: { type: Boolean, default: true }
    },
    {
        collection: "user",
        timestamps: true,
        versionKey: false
    }
);

export const AppUser = mongoose.model<IAppUser>("AppUser", appUserSchema);

/** Maps stored Better Auth roles onto the three dashboard roles. */
export const normalizeRole = (role?: unknown): AppRole => {
    const value = typeof role === "string" ? role.trim().toLowerCase() : "";
    if (value === "admin") return "admin";
    if (value === "store-manager" || value === "manager") return "store-manager";
    return "customer";
};
