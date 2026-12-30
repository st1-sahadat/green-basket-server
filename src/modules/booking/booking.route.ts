import express from "express";
import { BookingController } from "./booking.controller.js";
import { verifyToken } from "../../middlewares/verifyToken.js";

const router = express.Router();

// All booking/cart operations require a valid JWT.
router.use(verifyToken);

router.get('/', BookingController.getAllBookinges);
router.post('/', BookingController.createBooking);
router.delete('/', BookingController.clearBookings);
router.get('/:id', BookingController.getBookingById);
router.patch('/:id', BookingController.updateBooking);
router.delete('/:id', BookingController.deleteBooking);

export const BookingRoutes = router;
