import { IBooking } from "./booking.interface.js";
import { Booking } from "./booking.model.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const getAllBookinges = async (userId?: string) => {
    // const filter = userId ? { userId } : {};
    // const bookings = await Booking.find(filter).sort({ updatedAt: -1 });
    const pipeline = [
        {
            $addFields: {
                userObjectId: {
                    $toObjectId: '$userId'
                }
            }
        },
        {
            $lookup: {
                from: 'user',
                localField: 'userObjectId',
                foreignField: '_id',
                as: 'user'
            }
        },
        {
            $unwind: '$user'
        },
        {
            $addFields: {
                productsObjectId: {
                    $toObjectId: '$productId'
                }
            }
        },
        {
            $lookup: {
                from: 'products',
                localField: 'productsObjectId',
                foreignField: '_id',
                as: 'products'
            }
        },
        {
            $unwind: '$products'
        },
        
        {
            $project: {
                user: 1,
                products: 1,
                // userObjectId: 1,
                // productsObjectId: 1
            }
        }
    ]
    return Booking.aggregate(pipeline);
};

const createBooking = async (payload: Pick<IBooking, "productId" | "userId" | "quantity">) => {
    const productId = typeof payload.productId === "string" ? payload.productId.trim() : "";
    const userId = typeof payload.userId === "string" ? payload.userId.trim() : "";

    if (!productId) {
        throw createHttpError(400, "productId is required.");
    }
    if (!userId) {
        throw createHttpError(400, "userId is required.");
    }

    const requestedQuantity = Number(payload.quantity);
    const increment =
        Number.isFinite(requestedQuantity) && requestedQuantity > 0
            ? Math.floor(requestedQuantity)
            : 1;

    const booking = await Booking.findOneAndUpdate(
        { userId, productId },
        { $inc: { quantity: increment } },
        {
            returnDocument: "after",
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: false
        }
    );

    return booking;
};

const updateBooking = async (id: string, quantity: number) => {
    const nextQuantity = Math.floor(Number(quantity));
    if (!Number.isFinite(nextQuantity) || nextQuantity <= 0) {
        throw createHttpError(400, "quantity must be a positive number.");
    }

    const booking = await Booking.findByIdAndUpdate(
        id,
        { $set: { quantity: nextQuantity } },
        { returnDocument: "after", runValidators: true }
    );
    if (!booking) {
        throw createHttpError(404, `Booking with id ${id} not found.`);
    }
    return booking;
};

const deleteBooking = async (id: string) => {
    const booking = await Booking.findByIdAndDelete(id);
    if (!booking) {
        throw createHttpError(404, `Booking with id ${id} not found.`);
    }
    return booking;
};

const clearBookings = async (userId: string) => {
    const cleanedUserId = typeof userId === "string" ? userId.trim() : "";
    if (!cleanedUserId) {
        throw createHttpError(400, "userId is required.");
    }
    const result = await Booking.deleteMany({ userId: cleanedUserId });
    return result;
};

const getBookingById = async (id: string) => {
    const booking = await Booking.findById(id);
    if (!booking) {
        throw createHttpError(404, `Booking with id ${id} not found.`);
    }
    return booking;
};

export const BookingService = {
    getAllBookinges,
    createBooking,
    getBookingById,
    updateBooking,
    deleteBooking,
    clearBookings,
};
