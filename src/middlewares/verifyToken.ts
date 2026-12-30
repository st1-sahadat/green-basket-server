import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import env from "../config/env.js";
import {
    AppUser,
    normalizeRole,
    type AppRole
} from "../modules/user/user.model.js";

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

const issuer = process.env.BETTER_AUTH_URL || env.CLIENT_URL;
const JWKS = createRemoteJWKSet(new URL(`${env.CLIENT_URL}/api/auth/jwks`));

/**
 * Verifies a Better Auth JWT against the JWKS exposed by the Next.js
 * auth handler and resolves the matching active user from MongoDB.
 */
export const resolveJwtUser = async (token: string): Promise<AuthUser | null> => {
    try {
        const { payload } = await jwtVerify(token, JWKS, {
            issuer,
            audience: issuer
        });

        const userId = typeof payload.sub === "string" ? payload.sub : "";
        if (!userId || !Types.ObjectId.isValid(userId)) {
            return null;
        }

        const dbUser = await AppUser.findById(userId).lean();
        if (!dbUser || dbUser.isActive === false) {
            return null;
        }

        return {
            id: String(dbUser._id),
            name: dbUser.name ?? "",
            email: dbUser.email,
            image: dbUser.image ?? "",
            role: normalizeRole(dbUser.role)
        };
    } catch (error) {
        console.error("Token verification failed:", error);
        return null;
    }
};

const getBearerToken = (req: Request): string | null => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;

    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    return match?.[1]?.trim() || null;
};

// Protects routes that require a signed-in user.
export const verifyToken = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<Response | void> => {
    const token = getBearerToken(req);
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized!"
        });
    }

    const user = await resolveJwtUser(token);
    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized!"
        });
    }

    req.authUser = user;
    next();
};
