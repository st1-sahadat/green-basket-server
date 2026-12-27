import { BookingService } from "./booking.service.js";
const getAllBookinges = async (req, res, next) => {
    try {
        const userId = typeof req.query.userId === "string" ? req.query.userId : undefined;
        res.status(200).json({
            success: true,
            data: await BookingService.getAllBookinges(userId),
        });
    }
    catch (error) {
        next(error);
    }
};
const createBooking = async (req, res, next) => {
    try {
        const result = await BookingService.createBooking(req.body);
        res.status(201).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const getBookingById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await BookingService.getBookingById(id);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const updateBooking = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { quantity } = req.body;
        const result = await BookingService.updateBooking(id, quantity);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const deleteBooking = async (req, res, next) => {
    try {
        const { id } = req.params;
        const result = await BookingService.deleteBooking(id);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
const clearBookings = async (req, res, next) => {
    try {
        const userId = typeof req.query.userId === "string" ? req.query.userId : "";
        const result = await BookingService.clearBookings(userId);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};
export const BookingController = {
    getAllBookinges,
    createBooking,
    getBookingById,
    updateBooking,
    deleteBooking,
    clearBookings,
};
