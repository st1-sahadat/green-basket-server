import { Router } from 'express';
import { BranchRoutes } from '../modules/branch/branch.route.js';
import { ProductRoutes } from '../modules/product/product.route.js';



const router = Router();
const moduleRoutes = [
  {
    path: '/branches',
    route: BranchRoutes,
  },
  {
    path: '/products',
    route: ProductRoutes,
  }
];
moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
export default router;