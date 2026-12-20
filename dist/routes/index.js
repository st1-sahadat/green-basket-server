import { Router } from 'express';
import { BranchRoutes } from '../modules/branch/branch.route.js';
const router = Router();
const moduleRoutes = [
    {
        path: '/branches',
        route: BranchRoutes,
    },
];
moduleRoutes.forEach((route) => {
    router.use(route.path, route.route);
});
export default router;
