import { randomUUID } from "node:crypto";
import { Types, type PipelineStage } from "mongoose";
import { IBooking, IBookingItem } from "./booking.interface.js";
import { Booking } from "./booking.model.js";
import { Product } from "../product/product.model.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);
const round2 = (value: number) => Math.round(value * 100) / 100;

const asTrimmedString = (value: unknown): string =>
    typeof value === "string" ? value.trim() : "";

const parsePositiveQuantity = (value: unknown): number | null => {
    const quantity = Math.floor(Number(value));
    return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
};

const getEffectivePrice = (product: {
    price: number;
    discountPercent?: number;
    discountPrice?: number;
}): number => {
    const price = Number(product.price);
    if (!Number.isFinite(price)) return 0;

    const discountPercent = Number(product.discountPercent);
    if (!Number.isFinite(discountPercent) || discountPercent <= 0) {
        return round2(price);
    }

    const discountPrice = Number(product.discountPrice);
    if (Number.isFinite(discountPrice) && discountPrice > 0) {
        return round2(discountPrice);
    }

    return round2(price - (price * discountPercent) / 100);
};

const isOutOfStock = (product: {
    inStock?: boolean;
    stock?: number;
    availability?: string;
}): boolean => {
    if (product.inStock === false) return true;
    if (typeof product.stock === "number" && product.stock <= 0) return true;
    return (product.availability ?? "").trim().toLowerCase() === "out of stock";
};

const getAllBookinges = async (userId?: string) => {
    const cleanedUserId = typeof userId === "string" ? userId.trim() : "";
    const pipeline: PipelineStage[] = [];

    // Only return bookings that belong to the logged-in user when userId is provided.
    if (cleanedUserId) {
        pipeline.push({
            $match: {
                $expr: {
                    $eq: [{ $toString: "$userId" }, cleanedUserId]
                }
            }
        });
    }

    const fallbackItems = [
        { productId: "$productId", quantity: "$quantity", unitPrice: 0, lineTotal: 0 }
    ];

    pipeline.push(
        {
            $addFields: {
                baseItems: {
                    $cond: [
                        { $gt: [{ $size: { $ifNull: ["$items", []] } }, 0] },
                        "$items",
                        fallbackItems
                    ]
                },
                userObjectId: {
                    $convert: {
                        input: "$userId",
                        to: "objectId",
                        onError: null,
                        onNull: null
                    }
                }
            }
        },
        {
            $addFields: {
                itemsWithObjectId: {
                    $map: {
                        input: "$baseItems",
                        as: "item",
                        in: {
                            $mergeObjects: [
                                "$$item",
                                {
                                    productObjectId: {
                                        $convert: {
                                            input: "$$item.productId",
                                            to: "objectId",
                                            onError: null,
                                            onNull: null
                                        }
                                    }
                                }
                            ]
                        }
                    }
                }
            }
        },
        {
            $addFields: {
                productObjectIds: "$itemsWithObjectId.productObjectId"
            }
        },
        {
            $lookup: {
                from: "user",
                localField: "userObjectId",
                foreignField: "_id",
                as: "user"
            }
        },
        {
            $unwind: {
                path: "$user",
                preserveNullAndEmptyArrays: true
            }
        },
        {
            $lookup: {
                from: "products",
                localField: "productObjectIds",
                foreignField: "_id",
                as: "productDocs"
            }
        },
        {
            $addFields: {
                items: {
                    $map: {
                        input: "$itemsWithObjectId",
                        as: "item",
                        in: {
                            $mergeObjects: [
                                "$$item",
                                {
                                    product: {
                                        $arrayElemAt: [
                                            {
                                                $filter: {
                                                    input: "$productDocs",
                                                    as: "product",
                                                    cond: { $eq: ["$$product._id", "$$item.productObjectId"] }
                                                }
                                            },
                                            0
                                        ]
                                    }
                                }
                            ]
                        }
                    }
                },
                products: { $arrayElemAt: ["$productDocs", 0] }
            }
        },
        {
            $project: {
                baseItems: 0,
                itemsWithObjectId: 0,
                productObjectIds: 0,
                productDocs: 0,
                userObjectId: 0
            }
        },
        {
            $sort: { createdAt: -1 }
        }
    );

    return Booking.aggregate(pipeline);
};

interface CheckoutItemInput {
    productId?: unknown;
    quantity?: unknown;
}

interface CreateBookingPayload {
    userId?: unknown;
    productId?: unknown;
    quantity?: unknown;
    items?: unknown;
    customerName?: unknown;
    phone?: unknown;
    email?: unknown;
    address?: unknown;
    city?: unknown;
    area?: unknown;
    postalCode?: unknown;
    note?: unknown;
    paymentMethod?: unknown;
}

const buildOrderId = () =>
    `ORD-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

const createCheckoutBooking = async (payload: CreateBookingPayload) => {
    const userId = asTrimmedString(payload.userId);
    if (!userId) {
        throw createHttpError(400, "userId is required.");
    }

    if (!Array.isArray(payload.items) || payload.items.length === 0) {
        throw createHttpError(400, "At least one cart item is required.");
    }

    const normalizedItems = (payload.items as CheckoutItemInput[]).map((item) => {
        const productId = asTrimmedString(item?.productId);
        const quantity = parsePositiveQuantity(item?.quantity);

        if (!productId || !isValidId(productId)) {
            throw createHttpError(400, "A valid productId is required for every cart item.");
        }
        if (quantity === null) {
            throw createHttpError(400, "Item quantity must be a positive number.");
        }

        return { productId, quantity };
    });

    const uniqueProductIds = [...new Set(normalizedItems.map((item) => item.productId))];
    const products = await Product.find({ _id: { $in: uniqueProductIds } });
    const productMap = new Map(products.map((product) => [String(product._id), product]));

    const items: IBookingItem[] = normalizedItems.map(({ productId, quantity }) => {
        const product = productMap.get(productId);
        if (!product) {
            throw createHttpError(404, `Product with id ${productId} not found.`);
        }
        if (isOutOfStock(product)) {
            throw createHttpError(400, `${product.name} is out of stock.`);
        }
        if (typeof product.stock === "number" && quantity > product.stock) {
            throw createHttpError(400, `Only ${product.stock} unit(s) of ${product.name} are available.`);
        }

        const unitPrice = getEffectivePrice(product);
        return {
            productId,
            name: product.name,
            image: product.image,
            slug: product.slug,
            storeName: product.storeName,
            unitPrice,
            quantity,
            lineTotal: round2(unitPrice * quantity)
        };
    });

    const customerName = asTrimmedString(payload.customerName);
    const phone = asTrimmedString(payload.phone);
    const email = asTrimmedString(payload.email);
    const address = asTrimmedString(payload.address);
    const city = asTrimmedString(payload.city);
    const area = asTrimmedString(payload.area);
    const postalCode = asTrimmedString(payload.postalCode);
    const note = asTrimmedString(payload.note);

    if (!customerName) throw createHttpError(400, "Customer name is required.");
    if (!phone) throw createHttpError(400, "Phone number is required.");
    if (!address) throw createHttpError(400, "Delivery address is required.");
    if (!city) throw createHttpError(400, "City or district is required.");

    const paymentMethod = asTrimmedString(payload.paymentMethod) || "sslcommerz";
    if (!["sslcommerz", "cod"].includes(paymentMethod)) {
        throw createHttpError(400, "Unsupported payment method.");
    }

    const totalAmount = round2(items.reduce((sum, item) => sum + item.lineTotal, 0));
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        throw createHttpError(400, "Order total must be greater than zero.");
    }

    const booking = await Booking.create({
        orderId: buildOrderId(),
        userId,
        productId: items[0]?.productId,
        quantity: items.reduce((sum, item) => sum + item.quantity, 0),
        items,
        customerName,
        phone,
        email: email || undefined,
        address,
        city,
        area: area || undefined,
        postalCode: postalCode || undefined,
        note: note || undefined,
        paymentMethod,
        paymentStatus: "pending",
        orderStatus: "pending",
        totalAmount,
        currency: "BDT",
        payment: {
            provider: paymentMethod === "sslcommerz" ? "sslcommerz" : "cod",
            status: "pending",
            amount: totalAmount,
            currency: "BDT"
        }
    });

    return booking;
};

const createSingleBooking = async (payload: CreateBookingPayload) => {
    const productId = asTrimmedString(payload.productId);
    const userId = asTrimmedString(payload.userId);

    if (!productId) {
        throw createHttpError(400, "productId is required.");
    }
    if (!userId) {
        throw createHttpError(400, "userId is required.");
    }

    const requestedQuantity = Number(payload.quantity);
    const quantity =
        Number.isFinite(requestedQuantity) && requestedQuantity > 0
            ? Math.floor(requestedQuantity)
            : 1;

    let unitPrice = 0;
    if (isValidId(productId)) {
        const product = await Product.findById(productId);
        if (product) {
            unitPrice = getEffectivePrice(product);
        }
    }

    const lineTotal = round2(unitPrice * quantity);
    const booking = await Booking.create({
        orderId: buildOrderId(),
        userId,
        productId,
        quantity,
        items: [
            {
                productId,
                name: undefined,
                unitPrice,
                quantity,
                lineTotal
            }
        ],
        paymentMethod: "sslcommerz",
        paymentStatus: "pending",
        orderStatus: "pending",
        totalAmount: lineTotal,
        currency: "BDT",
        payment: {
            provider: "sslcommerz",
            status: "pending",
            amount: lineTotal,
            currency: "BDT"
        }
    });

    return booking;
};

const createBooking = async (payload: CreateBookingPayload) => {
    if (Array.isArray(payload.items) && payload.items.length > 0) {
        return createCheckoutBooking(payload);
    }
    return createSingleBooking(payload);
};

const updateBooking = async (id: string, quantity: number) => {
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid booking id.");
    }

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
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid booking id.");
    }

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
    if (!isValidId(id)) {
        throw createHttpError(400, "Invalid booking id.");
    }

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
