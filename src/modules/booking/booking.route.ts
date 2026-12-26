import express from "express";
import { BookingController } from "./booking.controller.js";

const router = express.Router();

router.get('/', BookingController.getAllBookinges);
router.post('/', BookingController.createBooking);
router.get('/:id', BookingController.getBookingById);

export const BookingRoutes = router;