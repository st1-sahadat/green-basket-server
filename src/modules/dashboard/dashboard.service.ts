import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { Booking } from "../booking/booking.model.js";
import { ORDER_STATUSES, type OrderStatus } from "../booking/booking.interface.js";
import { Product } from "../product/product.model.js";
import { Payment } from "../payment/payment.model.js";
import { Branch } from "../branch/branch.model.js";
import { AppUser, normalizeRole, type AppRole } from "../user/user.model.js";

const createHttpError = (statusCode: number, message: string) => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidId = (id: string) => Types.ObjectId.isValid(id);
const round2 = (value: number) => Math.round(value * 100) / 100;

const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
    "pending",
    "confirmed",
    "processing",
    "ready for delivery",
    "out for delivery"
];
const CANCELLABLE_ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed"];
const PAYMENT_STATUSES = ["initiated", "paid", "failed", "cancelled"] as const;

const asString = (value: unknown): string =>
    typeof value === "string" ? value.trim() : "";

const parseNumber = (value: unknown): number | null => {
    if (value === "" || value === null || value === undefined) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const isValidHttpUrl = (value: string): boolean => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

const slugify = (value: string): string =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "product";

const effectiveOrderStatus = (value: unknown): OrderStatus => {
    const status = typeof value === "string" ? value.trim().toLowerCase() : "";
    return (ORDER_STATUSES as readonly string[]).includes(status)
        ? (status as OrderStatus)
        : "pending";
};

/* -------------------------------------------------------------------------- */
/*                                   Profile                                  */
/* -------------------------------------------------------------------------- */

interface RawUser {
    _id: string | Types.ObjectId;
    name?: string;
    email: string;
    image?: string;
    role?: string;
    isActive?: boolean;
}

const mapProfile = (user: RawUser) => ({
    id: String(user._id),
    name: user.name ?? "",
    email: user.email,
    image: user.image ?? "",
    role: normalizeRole(user.role),
    rawRole: user.role ?? "normal-user",
    isActive: user.isActive !== false
});

const getProfile = async (userId: string) => {
    const user = await AppUser.findById(userId).lean();
    if (!user) {
        throw createHttpError(404, "Profile not found.");
    }
    return mapProfile(user as unknown as RawUser);
};

const updateProfile = async (
    userId: string,
    payload: { name?: unknown; image?: unknown }
) => {
    const updates: Record<string, unknown> = {};

    if (payload.name !== undefined) {
        const name = asString(payload.name);
        if (!name) throw createHttpError(400, "Name is required.");
        if (name.length > 80) {
            throw createHttpError(400, "Name must be 80 characters or fewer.");
        }
        updates.name = name;
    }

    if (payload.image !== undefined) {
        const image = asString(payload.image);
        if (image && !isValidHttpUrl(image)) {
            throw createHttpError(400, "Image must be a valid http(s) URL.");
        }
        updates.image = image;
    }

    if (Object.keys(updates).length === 0) {
        throw createHttpError(400, "Nothing to update.");
    }

    const user = await AppUser.findByIdAndUpdate(
        userId,
        { $set: updates },
        { returnDocument: "after" }
    ).lean();
    if (!user) {
        throw createHttpError(404, "Profile not found.");
    }
    return mapProfile(user as unknown as RawUser);
};

/* -------------------------------------------------------------------------- */
/*                                    Admin                                   */
/* -------------------------------------------------------------------------- */

const getAdminStats = async () => {
    const [
        totalCustomers,
        totalStoreManagers,
        totalStores,
        totalProducts,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        revenueAgg
    ] = await Promise.all([
        AppUser.countDocuments({
            role: { $nin: ["admin", "store-manager", "manager"] }
        }),
        AppUser.countDocuments({ role: { $in: ["store-manager", "manager"] } }),
        Branch.countDocuments(),
        Product.countDocuments(),
        Booking.countDocuments(),
        Booking.aggregate([
            { $addFields: { status: { $ifNull: ["$orderStatus", "pending"] } } },
            { $match: { status: { $in: ACTIVE_ORDER_STATUSES } } },
            { $count: "count" }
        ]),
        Booking.aggregate([
            { $addFields: { status: { $ifNull: ["$orderStatus", "pending"] } } },
            { $match: { status: "delivered" } },
            { $count: "count" }
        ]),
        Payment.aggregate([
            { $match: { status: "paid" } },
            {
                $group: {
                    _id: null,
                    totalMinor: { $sum: { $ifNull: ["$amount.amountMinor", 0] } }
                }
            }
        ])
    ]);

    return {
        totalCustomers,
        totalStoreManagers,
        totalStores,
        totalProducts,
        totalOrders,
        pendingOrders: pendingOrders[0]?.count ?? 0,
        deliveredOrders: deliveredOrders[0]?.count ?? 0,
        totalRevenue: round2((revenueAgg[0]?.totalMinor ?? 0) / 100)
    };
};

const getStoreManagers = async () => {
    const rows = await AppUser.aggregate([
        { $match: { role: { $in: ["store-manager", "manager"] } } },
        { $addFields: { uid: { $toString: "$_id" } } },
        {
            $lookup: {
                from: "branches",
                localField: "uid",
                foreignField: "managerId",
                as: "storeDoc"
            }
        },
        { $sort: { createdAt: -1 } }
    ]);

    return rows.map((row) => {
        const storeDoc = Array.isArray(row.storeDoc) ? row.storeDoc[0] : null;
        return {
            id: String(row._id),
            name: row.name ?? "",
            email: row.email ?? "",
            image: row.image ?? "",
            isActive: row.isActive !== false,
            createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
            store: storeDoc
                ? {
                      id: String(storeDoc._id),
                      branchCode: storeDoc.branchCode,
                      name: storeDoc.name,
                      district: storeDoc.district,
                      area: storeDoc.area
                  }
                : null
        };
    });
};

const setManagerActive = async (managerId: string, isActive: unknown) => {
    if (!isValidId(managerId)) {
        throw createHttpError(400, "Invalid store manager id.");
    }
    if (typeof isActive !== "boolean") {
        throw createHttpError(400, "isActive must be a boolean.");
    }

    const manager = await AppUser.findById(managerId).lean();
    if (!manager || normalizeRole(manager.role) !== "store-manager") {
        throw createHttpError(404, "Store manager not found.");
    }

    await AppUser.findByIdAndUpdate(managerId, { $set: { isActive } });
    return {
        id: String(manager._id),
        name: manager.name ?? "",
        email: manager.email,
        isActive
    };
};

const getBranches = async () => {
    const branches = await Branch.find().sort({ branchCode: 1 }).lean();
    return branches.map((branch) => ({
        id: String(branch._id),
        branchCode: branch.branchCode,
        name: branch.name,
        address: branch.address,
        district: branch.district,
        area: branch.area,
        phone: branch.phone,
        managerId: branch.managerId ?? null
    }));
};

const assignManagerStore = async (managerId: string, branchId: unknown) => {
    if (!isValidId(managerId)) {
        throw createHttpError(400, "Invalid store manager id.");
    }

    const manager = await AppUser.findById(managerId).lean();
    if (!manager || normalizeRole(manager.role) !== "store-manager") {
        throw createHttpError(404, "Store manager not found.");
    }

    const targetId = asString(branchId);
    if (!targetId) {
        await Branch.updateMany({ managerId }, { $unset: { managerId: "" } });
        return { id: String(manager._id), store: null };
    }

    if (!isValidId(targetId)) {
        throw createHttpError(400, "Invalid store id.");
    }
    const branch = await Branch.findById(targetId);
    if (!branch) {
        throw createHttpError(404, "Store not found.");
    }

    // One store per manager: detach the manager from any previously assigned store.
    await Branch.updateMany(
        { managerId, _id: { $ne: branch._id } },
        { $unset: { managerId: "" } }
    );
    branch.managerId = managerId;
    await branch.save();

    return {
        id: String(manager._id),
        store: {
            id: String(branch._id),
            branchCode: branch.branchCode,
            name: branch.name,
            district: branch.district,
            area: branch.area
        }
    };
};

const getTransactions = async (rawStatus?: string) => {
    const status = asString(rawStatus).toLowerCase();
    const match: Record<string, unknown> = {};
    if (status && status !== "all") {
        if (!(PAYMENT_STATUSES as readonly string[]).includes(status)) {
            throw createHttpError(400, "Invalid payment status filter.");
        }
        match.status = status;
    }

    const rows = await Payment.aggregate([
        { $match: match },
        {
            $addFields: {
                bookingObjectId: {
                    $convert: {
                        input: "$bookingId",
                        to: "objectId",
                        onError: null,
                        onNull: null
                    }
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
            $lookup: {
                from: "bookings",
                localField: "bookingObjectId",
                foreignField: "_id",
                as: "booking"
            }
        },
        { $unwind: { path: "$booking", preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: "user",
                localField: "userObjectId",
                foreignField: "_id",
                as: "user"
            }
        },
        { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        { $sort: { createdAt: -1 } },
        {
            $project: {
                _id: 0,
                id: { $toString: "$_id" },
                transactionId: { $ifNull: ["$transactionId", ""] },
                bookingId: { $ifNull: ["$bookingId", ""] },
                orderId: { $ifNull: ["$booking.orderId", ""] },
                customerName: { $ifNull: ["$booking.customerName", "$user.name"] },
                customerEmail: { $ifNull: ["$booking.email", "$user.email"] },
                amount: {
                    $round: [
                        {
                            $divide: [
                                { $ifNull: ["$amount.amountMinor", 0] },
                                100
                            ]
                        },
                        2
                    ]
                },
                currency: { $ifNull: ["$amount.currency", "BDT"] },
                status: { $ifNull: ["$status", "initiated"] },
                provider: { $ifNull: ["$provider", "sslcommerz"] },
                paymentMethod: { $ifNull: ["$booking.paymentMethod", "sslcommerz"] },
                createdAt: 1
            }
        }
    ]);

    return rows.map((row) => ({
        ...row,
        customerName: row.customerName ?? "Unknown customer",
        customerEmail: row.customerEmail ?? "",
        createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt
    }));
};

/* -------------------------------------------------------------------------- */
/*                              Store Manager                                 */
/* -------------------------------------------------------------------------- */

interface RawBranch {
    _id: string | Types.ObjectId;
    branchCode: string;
    name: string;
    address: string;
    district: string;
    area: string;
    phone: string;
    managerId?: string;
}

const mapStore = (branch: RawBranch) => ({
    id: String(branch._id),
    branchCode: branch.branchCode,
    name: branch.name,
    address: branch.address,
    district: branch.district,
    area: branch.area,
    phone: branch.phone
});

const resolveManagerStore = async (userId: string): Promise<RawBranch> => {
    const branch = await Branch.findOne({ managerId: userId }).lean();
    if (!branch) {
        throw createHttpError(
            400,
            "No store is assigned to your account yet. Please ask an administrator to assign a store."
        );
    }
    return branch as unknown as RawBranch;
};

/**
 * Products owned by a branch. New products carry branchId; legacy rows without
 * branchId fall back to matching the store name.
 */
const storeProductFilter = (branch: RawBranch) => ({
    $or: [
        { branchId: String(branch._id) },
        { branchId: { $eq: null }, storeName: branch.name }
    ]
});

interface ManagerBookingRow {
    _id: string | Types.ObjectId;
    items?: Array<{
        productId?: string;
        storeName?: string;
        lineTotal?: number;
        quantity?: number;
    }>;
    orderStatus?: string;
    [key: string]: unknown;
}

type ManagerItemMatcher = (item: {
    productId?: string;
    storeName?: string;
}) => boolean;

/**
 * Loads bookings that contain at least one item from this branch and returns
 * the item matcher so every manager endpoint uses the exact same store scope.
 * Orders for products that still exist in another branch/catalog are excluded
 * even when two branches share the same display name.
 */
const getManagerBookings = async (branch: RawBranch) => {
    const productRows = await Product.find(storeProductFilter(branch))
        .select({ _id: 1 })
        .lean();
    const ownProductIds = new Set(productRows.map((row) => String(row._id)));

    const candidates = (await Booking.find({ "items.storeName": branch.name })
        .sort({ createdAt: -1 })
        .lean()) as unknown as ManagerBookingRow[];

    const foreignIds = new Set<string>();
    for (const booking of candidates) {
        for (const item of booking.items ?? []) {
            const productId = String(item.productId ?? "");
            if (productId && !ownProductIds.has(productId)) foreignIds.add(productId);
        }
    }

    const foreignExisting = new Set<string>();
    if (foreignIds.size > 0) {
        const existingRows = await Product.find({
            _id: { $in: [...foreignIds].filter(isValidId) }
        })
            .select({ _id: 1 })
            .lean();
        for (const row of existingRows) foreignExisting.add(String(row._id));
    }

    const matchesItem: ManagerItemMatcher = (item) => {
        const productId = String(item.productId ?? "");
        if (productId && ownProductIds.has(productId)) return true;
        if (item.storeName !== branch.name) return false;
        // Legacy fallback for order items whose product was deleted later.
        return !productId || !foreignExisting.has(productId);
    };

    const bookings = candidates.filter((booking) =>
        (booking.items ?? []).some((item) => matchesItem(item))
    );

    return { bookings, matchesItem };
};

const getManagerStats = async (userId: string) => {
    const branch = await resolveManagerStore(userId);
    const { bookings, matchesItem } = await getManagerBookings(branch);

    let pendingOrders = 0;
    let completedOrders = 0;
    let totalSales = 0;

    for (const booking of bookings) {
        const status = effectiveOrderStatus(booking.orderStatus);
        if (ACTIVE_ORDER_STATUSES.includes(status)) pendingOrders += 1;
        if (status === "delivered") completedOrders += 1;
        if (status !== "cancelled") {
            for (const item of booking.items ?? []) {
                if (matchesItem(item)) {
                    totalSales += Number(item.lineTotal) || 0;
                }
            }
        }
    }

    const scope = storeProductFilter(branch);
    const [totalProducts, availableProducts, lowStock, outOfStock] = await Promise.all([
        Product.countDocuments(scope),
        Product.countDocuments({ $and: [scope, { inStock: true, stock: { $gt: 0 } }] }),
        Product.countDocuments({ $and: [scope, { stock: { $gt: 0, $lte: 5 } }] }),
        Product.countDocuments({
            $and: [scope, { $or: [{ stock: { $lte: 0 } }, { inStock: false }] }]
        })
    ]);

    return {
        store: mapStore(branch),
        stats: {
            totalProducts,
            availableProducts,
            lowStock,
            outOfStock,
            totalOrders: bookings.length,
            pendingOrders,
            completedOrders,
            totalSales: round2(totalSales)
        }
    };
};

const getManagerProducts = async (userId: string) => {
    const branch = await resolveManagerStore(userId);
    const products = await Product.find(storeProductFilter(branch))
        .sort({ name: 1 })
        .lean();
    return {
        store: mapStore(branch),
        products: products.map((product) => ({
            ...product,
            _id: String(product._id)
        }))
    };
};

interface ProductInput {
    name?: unknown;
    description?: unknown;
    category?: unknown;
    price?: unknown;
    unit?: unknown;
    unitValue?: unknown;
    discountPrice?: unknown;
    stock?: unknown;
    image?: unknown;
    brand?: unknown;
    subCategory?: unknown;
}

const CATEGORIES = ["Fruits", "Cosmetics", "Monohori"];

const validateImageUrl = (image: unknown): string => {
    const value = asString(image);
    if (!value) throw createHttpError(400, "Image URL is required.");
    if (!isValidHttpUrl(value)) {
        throw createHttpError(400, "Image must be a valid http(s) URL.");
    }
    return value;
};

const validateProductBasics = (payload: ProductInput) => {
    const name = asString(payload.name);
    if (!name) throw createHttpError(400, "Product name is required.");
    if (name.length > 120) {
        throw createHttpError(400, "Product name must be 120 characters or fewer.");
    }

    const description = asString(payload.description);
    if (!description) throw createHttpError(400, "Description is required.");

    const category = asString(payload.category);
    if (!CATEGORIES.includes(category)) {
        throw createHttpError(400, `Category must be one of: ${CATEGORIES.join(", ")}.`);
    }

    const unit = asString(payload.unit);
    if (!unit) throw createHttpError(400, "Unit is required (for example kg or pcs).");

    const unitValue = parseNumber(payload.unitValue);
    if (unitValue !== null && unitValue <= 0) {
        throw createHttpError(400, "Unit value must be greater than zero.");
    }

    const price = parseNumber(payload.price);
    if (price === null || price <= 0) {
        throw createHttpError(400, "Price must be greater than zero.");
    }

    const stock = parseNumber(payload.stock);
    if (stock === null || stock < 0 || !Number.isInteger(stock)) {
        throw createHttpError(400, "Stock must be a whole number of zero or more.");
    }

    const discountPrice = parseNumber(payload.discountPrice);
    if (discountPrice !== null && (discountPrice < 0 || discountPrice > price)) {
        throw createHttpError(400, "Discounted price must be between 0 and the regular price.");
    }

    return {
        name,
        description,
        category,
        unit,
        unitValue: unitValue ?? 1,
        price: round2(price),
        discountPrice: discountPrice ?? round2(price),
        stock
    };
};

const pricingFields = (price: number, discountPrice: number) => {
    const hasDiscount = discountPrice > 0 && discountPrice < price;
    return {
        discountPrice: hasDiscount ? round2(discountPrice) : round2(price),
        discountPercent: hasDiscount
            ? round2(((price - discountPrice) / price) * 100)
            : 0
    };
};

const createManagerProduct = async (userId: string, payload: ProductInput) => {
    const branch = await resolveManagerStore(userId);
    const basics = validateProductBasics(payload);
    const image = validateImageUrl(payload.image);
    const pricing = pricingFields(basics.price, basics.discountPrice);
    const inStock = basics.stock > 0;

    const product = await Product.create({
        name: basics.name,
        slug: `${slugify(basics.name)}-${randomUUID().slice(0, 6)}`,
        description: basics.description,
        image,
        storeName: branch.name,
        branchId: String(branch._id),
        storeCode: `GB-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`,
        category: basics.category,
        subCategory: asString(payload.subCategory) || "General",
        brand: asString(payload.brand) || branch.name,
        unit: basics.unit,
        unitValue: basics.unitValue,
        price: basics.price,
        discountPercent: pricing.discountPercent,
        discountPrice: pricing.discountPrice,
        currency: "BDT",
        stock: basics.stock,
        availability: inStock ? "In Stock" : "Out of Stock",
        inStock,
        rating: 0,
        totalReviews: 0,
        sku: `SKU-${randomUUID().slice(0, 8).toUpperCase()}`,
        tags: [],
        isFeatured: false
    });

    return { ...product.toObject(), _id: String(product._id) };
};

const updateManagerProduct = async (
    userId: string,
    productId: string,
    payload: ProductInput
) => {
    const branch = await resolveManagerStore(userId);
    if (!isValidId(productId)) {
        throw createHttpError(400, "Invalid product id.");
    }
    const existing = await Product.findOne({
        $and: [{ _id: productId }, storeProductFilter(branch)]
    });
    if (!existing) {
        throw createHttpError(404, "Product not found in your store.");
    }

    const updates: Record<string, unknown> = {};

    if (payload.name !== undefined) {
        const name = asString(payload.name);
        if (!name) throw createHttpError(400, "Product name is required.");
        updates.name = name;
    }
    if (payload.description !== undefined) {
        const description = asString(payload.description);
        if (!description) throw createHttpError(400, "Description is required.");
        updates.description = description;
    }
    if (payload.category !== undefined) {
        const category = asString(payload.category);
        if (!CATEGORIES.includes(category)) {
            throw createHttpError(400, `Category must be one of: ${CATEGORIES.join(", ")}.`);
        }
        updates.category = category;
    }
    if (payload.unit !== undefined) {
        const unit = asString(payload.unit);
        if (!unit) throw createHttpError(400, "Unit is required.");
        updates.unit = unit;
    }
    if (payload.unitValue !== undefined) {
        const unitValue = parseNumber(payload.unitValue);
        if (unitValue === null || unitValue <= 0) {
            throw createHttpError(400, "Unit value must be greater than zero.");
        }
        updates.unitValue = unitValue;
    }
    if (payload.image !== undefined) {
        updates.image = validateImageUrl(payload.image);
    }
    if (payload.brand !== undefined) {
        updates.brand = asString(payload.brand) || branch.name;
    }
    if (payload.subCategory !== undefined) {
        updates.subCategory = asString(payload.subCategory) || "General";
    }

    let nextPrice = Number(existing.price);
    let nextDiscountPrice = Number(existing.discountPrice);

    if (payload.price !== undefined) {
        const price = parseNumber(payload.price);
        if (price === null || price <= 0) {
            throw createHttpError(400, "Price must be greater than zero.");
        }
        nextPrice = round2(price);
        updates.price = nextPrice;
        // Keep the existing discount value only if it is still below the new price.
        if (payload.discountPrice === undefined && nextDiscountPrice >= nextPrice) {
            nextDiscountPrice = nextPrice;
        }
    }

    if (payload.discountPrice !== undefined) {
        const discountPrice = parseNumber(payload.discountPrice);
        if (discountPrice === null || discountPrice < 0) {
            throw createHttpError(400, "Discounted price must be zero or more.");
        }
        nextDiscountPrice = round2(discountPrice);
    }

    if (payload.discountPrice !== undefined || payload.price !== undefined) {
        if (nextDiscountPrice > nextPrice) {
            throw createHttpError(400, "Discounted price cannot be higher than the regular price.");
        }
        const pricing = pricingFields(nextPrice, nextDiscountPrice);
        updates.discountPrice = pricing.discountPrice;
        updates.discountPercent = pricing.discountPercent;
    }

    if (payload.stock !== undefined) {
        const stock = parseNumber(payload.stock);
        if (stock === null || stock < 0 || !Number.isInteger(stock)) {
            throw createHttpError(400, "Stock must be a whole number of zero or more.");
        }
        const inStock = stock > 0;
        updates.stock = stock;
        updates.inStock = inStock;
        updates.availability = inStock ? "In Stock" : "Out of Stock";
    }

    if (Object.keys(updates).length === 0) {
        throw createHttpError(400, "Nothing to update.");
    }

    const updated = await Product.findByIdAndUpdate(
        existing._id,
        { $set: updates },
        { returnDocument: "after", runValidators: true }
    ).lean();
    if (!updated) {
        throw createHttpError(404, "Product not found in your store.");
    }
    return { ...updated, _id: String(updated._id) };
};

const deleteManagerProduct = async (userId: string, productId: string) => {
    const branch = await resolveManagerStore(userId);
    if (!isValidId(productId)) {
        throw createHttpError(400, "Invalid product id.");
    }
    const deleted = await Product.findOneAndDelete({
        $and: [{ _id: productId }, storeProductFilter(branch)]
    }).lean();
    if (!deleted) {
        throw createHttpError(404, "Product not found in your store.");
    }
    return { id: String(deleted._id), name: deleted.name };
};

const mapManagerOrder = (
    booking: Record<string, any>,
    matchesItem: ManagerItemMatcher
) => {
    const items = Array.isArray(booking.items) ? booking.items : [];
    const myItems = items.filter((item: any) => matchesItem(item));
    return {
        id: String(booking._id),
        orderId: booking.orderId,
        customerName: booking.customerName || "Customer",
        customerEmail: booking.email || "",
        phone: booking.phone || "",
        address: booking.address || "",
        city: booking.city || "",
        storeItems: myItems.map((item: any) => ({
            name: item.name || "Product",
            quantity: Number(item.quantity) || 0,
            lineTotal: Number(item.lineTotal) || 0
        })),
        totalAmount: Number(booking.totalAmount) || 0,
        paymentMethod: booking.paymentMethod || "sslcommerz",
        paymentStatus: booking.paymentStatus || "pending",
        orderStatus: effectiveOrderStatus(booking.orderStatus),
        createdAt:
            booking.createdAt instanceof Date
                ? booking.createdAt.toISOString()
                : booking.createdAt
    };
};

const getManagerOrders = async (userId: string) => {
    const branch = await resolveManagerStore(userId);
    const { bookings, matchesItem } = await getManagerBookings(branch);
    return bookings.map((booking) =>
        mapManagerOrder(booking as unknown as Record<string, any>, matchesItem)
    );
};

const updateManagerOrderStatus = async (
    userId: string,
    bookingId: string,
    rawStatus: unknown
) => {
    const branch = await resolveManagerStore(userId);
    if (!isValidId(bookingId)) {
        throw createHttpError(400, "Invalid order id.");
    }
    const status = asString(rawStatus).toLowerCase();
    if (!(ORDER_STATUSES as readonly string[]).includes(status)) {
        throw createHttpError(
            400,
            `Status must be one of: ${ORDER_STATUSES.join(", ")}.`
        );
    }

    const { bookings, matchesItem } = await getManagerBookings(branch);
    const scoped = bookings.find((row) => String(row._id) === bookingId);
    if (!scoped) {
        throw createHttpError(404, "Order not found for your store.");
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw createHttpError(404, "Order not found for your store.");
    }

    booking.orderStatus = status as OrderStatus;
    await booking.save();
    return mapManagerOrder(
        booking.toObject() as unknown as Record<string, any>,
        matchesItem
    );
};

/* -------------------------------------------------------------------------- */
/*                                  Customer                                  */
/* -------------------------------------------------------------------------- */

const mapCustomerOrder = (booking: Record<string, any>) => {
    const items = Array.isArray(booking.items) ? booking.items : [];
    const storeNames = [
        ...new Set(
            items
                .map((item: any) => (typeof item.storeName === "string" ? item.storeName.trim() : ""))
                .filter(Boolean)
        )
    ];
    const orderStatus = effectiveOrderStatus(booking.orderStatus);
    const paymentStatus = booking.paymentStatus || "pending";

    return {
        id: String(booking._id),
        orderId: booking.orderId,
        storeName: storeNames.join(", ") || "GreenBasket",
        items: items.map((item: any) => ({
            productId: String(item.productId ?? ""),
            name: item.name || "Product",
            image: item.image || "",
            quantity: Number(item.quantity) || 0,
            unitPrice: Number(item.unitPrice) || 0,
            lineTotal: Number(item.lineTotal) || 0
        })),
        itemCount: items.reduce(
            (sum: number, item: any) => sum + (Number(item.quantity) || 0),
            0
        ),
        totalAmount: Number(booking.totalAmount) || 0,
        currency: booking.currency || "BDT",
        paymentMethod: booking.paymentMethod || "sslcommerz",
        paymentStatus,
        orderStatus,
        canCancel:
            CANCELLABLE_ORDER_STATUSES.includes(orderStatus) &&
            paymentStatus !== "paid",
        shipping: {
            customerName: booking.customerName || "",
            phone: booking.phone || "",
            address: booking.address || "",
            city: booking.city || "",
            area: booking.area || ""
        },
        createdAt:
            booking.createdAt instanceof Date
                ? booking.createdAt.toISOString()
                : booking.createdAt
    };
};

const getCustomerStats = async (userId: string) => {
    const bookings = await Booking.find({ userId }).sort({ createdAt: -1 }).lean();
    const mapped = bookings.map((booking) =>
        mapCustomerOrder(booking as unknown as Record<string, any>)
    );

    return {
        stats: {
            totalOrders: mapped.length,
            pendingOrders: mapped.filter((order) =>
                ACTIVE_ORDER_STATUSES.includes(order.orderStatus)
            ).length,
            completedOrders: mapped.filter((order) => order.orderStatus === "delivered")
                .length,
            cancelledOrders: mapped.filter((order) => order.orderStatus === "cancelled")
                .length
        },
        recentOrders: mapped.slice(0, 5)
    };
};

const getCustomerOrders = async (userId: string) => {
    const bookings = await Booking.find({ userId }).sort({ createdAt: -1 }).lean();
    return bookings.map((booking) =>
        mapCustomerOrder(booking as unknown as Record<string, any>)
    );
};

const cancelCustomerOrder = async (userId: string, bookingId: string) => {
    if (!isValidId(bookingId)) {
        throw createHttpError(400, "Invalid order id.");
    }

    const booking = await Booking.findOne({ _id: bookingId, userId });
    if (!booking) {
        throw createHttpError(404, "Order not found.");
    }

    const status = effectiveOrderStatus(booking.orderStatus);
    if (!CANCELLABLE_ORDER_STATUSES.includes(status)) {
        throw createHttpError(
            400,
            "Only pending or confirmed orders can be cancelled."
        );
    }
    if (booking.paymentStatus === "paid") {
        throw createHttpError(
            400,
            "Paid orders cannot be cancelled online. Please contact support."
        );
    }

    booking.orderStatus = "cancelled";
    if (booking.paymentStatus === "pending") {
        booking.paymentStatus = "cancelled";
        booking.set("payment.status", "cancelled");
    }
    await booking.save();

    return mapCustomerOrder(
        booking.toObject() as unknown as Record<string, any>
    );
};

export const DashboardService = {
    getProfile,
    updateProfile,
    getAdminStats,
    getStoreManagers,
    setManagerActive,
    getBranches,
    assignManagerStore,
    getTransactions,
    getManagerStats,
    getManagerProducts,
    createManagerProduct,
    updateManagerProduct,
    deleteManagerProduct,
    getManagerOrders,
    updateManagerOrderStatus,
    getCustomerStats,
    getCustomerOrders,
    cancelCustomerOrder
};

export type { AppRole };
