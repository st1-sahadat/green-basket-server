import type { NextFunction, Request, Response } from "express";
import env from "../config/env.js";
import { AppUser, normalizeRole } from "../modules/user/user.model.js";
import { resolveJwtUser, type AuthUser } from "./verifyToken.js";

export type { AuthUser };

interface SessionResponse {
    user?: {
        id?: string;
    } | null;
}

const getBearerToken = (req: Request): string | null => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    return match?.[1]?.trim() || null;
};

/**
 * Verifies a Better Auth JWT when an Authorization header is present.
 * Otherwise falls back to the Better Auth session cookie against the
 * Next.js auth handler. Either way the user's role/active flag is loaded
 * from MongoDB, so the browser never gets to claim its own role or id.
 */
export const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            const token = getBearerToken(req);
            const user = token ? await resolveJwtUser(token) : null;
            if (!user) {
                res.status(401).json({
                    success: false,
                    message: "Your session is invalid or has expired. Please sign in again."
                });
                return;
            }

            req.authUser = user;
            next();
            return;
        }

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
    (...roles: AuthUser["role"][]) =>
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
