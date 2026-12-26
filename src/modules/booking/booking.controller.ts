import { NextFunction, Request, Response } from "express";
import { BookingService } from "./booking.service.js";


const getAllBookinges = async (req: Request, res: Response, next: NextFunction) =>{
    try {
        res.status(200).json({
            seccess: true,
            data: await BookingService.getAllBookinges(),
        })
    }catch (error) {
        next(error);
    }
};


const createBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await BookingService.createBooking(req.body);
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        next(error);
    }
};

const getBookingById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params as {id : string};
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


export const BookingController = {
    getAllBookinges,
    createBooking,
    getBookingById,
};
