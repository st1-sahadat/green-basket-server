import express from "express";
import { BookingController } from "./booking.controller.js";

const router = express.Router();

router.get('/', BookingController.getAllBookinges);
router.post('/', BookingController.createBooking);
router.delete('/', BookingController.clearBookings);
router.get('/:id', BookingController.getBookingById);
router.patch('/:id', BookingController.updateBooking);
router.delete('/:id', BookingController.deleteBooking);

export const BookingRoutes = router;
