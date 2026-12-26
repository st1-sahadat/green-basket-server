import { IBooking } from "./booking.interface.js";
import { Booking } from "./booking.model.js";


const getAllBookinges = async () => {
    const products = await Booking.find();
    return products;
};


const createBooking = async (payload: IBooking) =>{
    const existingBranch = await Booking.findOne({ branchCode: payload.sku });
    if (existingBranch) {
        throw new Error(`Branch with code ${payload.sku} already exists.`);
    }
    const branch = await Booking.create(payload);
    return branch;
}

const getBookingById = async (id: string) =>{
    const products = await Booking.findById(id);
    if (!products){
        throw new Error(`Branch with id ${id} not found.`);
    }
    return products;
}

export const BookingService = {
    getAllBookinges,
    createBooking,
    getBookingById,
}