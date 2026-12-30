import { Router } from 'express';
import { BranchRoutes } from '../modules/branch/branch.route.js';
import { ProductRoutes } from '../modules/product/product.route.js';
import { BookingRoutes } from '../modules/booking/booking.route.js';
import { PaymentRoutes } from '../modules/payment/payment.route.js';
import { DashboardRoutes } from '../modules/dashboard/dashboard.route.js';
import { verifyToken } from '../middlewares/verifyToken.js';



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
  }
];
moduleRoutes.forEach((route) => {
  router.use(route.path, verifyToken, route.route);
});
export default router;
