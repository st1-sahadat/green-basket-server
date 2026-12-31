import { Router } from 'express';
import { BranchRoutes } from '../modules/branch/branch.route.js';
import { ProductRoutes } from '../modules/product/product.route.js';
import { BookingRoutes } from '../modules/booking/booking.route.js';
import { PaymentRoutes } from '../modules/payment/payment.route.js';
import { DashboardRoutes } from '../modules/dashboard/dashboard.route.js';
import { chatRouter } from '../modules/chat/chat.routes.js';
const router = Router();
const moduleRoutes = [
    {
        path: '/branches',
        route: BranchRoutes,
    },
    {
        path: '/products',
        route: ProductRoutes,
    },
    {
        path: '/bookings',
        route: BookingRoutes,
    },
    {
        path: '/payments',
        route: PaymentRoutes,
    },
    {
        path: '/dashboard',
        route: DashboardRoutes,
    },
    {
        path: '/chat',
        route: chatRouter,
    },
];
moduleRoutes.forEach((route) => {
    router.use(route.path, route.route);
});
export default router;
