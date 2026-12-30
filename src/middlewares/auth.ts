import type { NextFunction, Request, Response } from "express";
import env from "../config/env.js";
import { AppUser, normalizeRole, type AppRole } from "../modules/user/user.model.js";

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    image: string;
    role: AppRole;
}

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            authUser?: AuthUser;
        }
    }
}

interface SessionResponse {
    user?: {
        id?: string;
    } | null;
}

/**
 * Verifies the Better Auth session cookie against the Next.js auth handler,
 * then loads the user's role/active flag from MongoDB. The browser never gets
 * to claim its own role or user id.
 */
export const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const cookie = req.headers.cookie;
        if (!cookie) {
            res.status(401).json({
                success: false,
                message: "Authentication required. Please sign in."
            });
            return;
        }

        const response = await fetch(`${env.CLIENT_URL}/api/auth/get-session`, {
            headers: {
                cookie,
                accept: "application/json"
            },
            cache: "no-store"
        });

        if (!response.ok) {
            res.status(401).json({
                success: false,
                message: "Your session is invalid or has expired. Please sign in again."
            });
            return;
        }

        const session = (await response.json().catch(() => null)) as SessionResponse | null;
        const userId = session?.user?.id;
        if (!userId) {
            res.status(401).json({
                success: false,
                message: "Authentication required. Please sign in."
            });
            return;
        }

        const dbUser = await AppUser.findById(userId).lean();
        if (!dbUser) {
            res.status(401).json({
                success: false,
                message: "Your account could not be found. Please sign in again."
            });
            return;
        }

        if (dbUser.isActive === false) {
            res.status(403).json({
                success: false,
                code: "ACCOUNT_DEACTIVATED",
                message:
                    "Your account has been deactivated. Please contact the GreenBasket administrator."
            });
            return;
        }

        req.authUser = {
            id: String(dbUser._id),
            name: dbUser.name ?? "",
            email: dbUser.email,
            image: dbUser.image ?? "",
            role: normalizeRole(dbUser.role)
        };

        next();
    } catch (error) {
        next(error);
    }
};

export const requireRole =
    (...roles: AppRole[]) =>
    (req: Request, res: Response, next: NextFunction): void => {
        if (!req.authUser) {
            res.status(401).json({
                success: false,
                message: "Authentication required. Please sign in."
            });
            return;
        }

        if (!roles.includes(req.authUser.role)) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
            return;
        }

        next();
    };
