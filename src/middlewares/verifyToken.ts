import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";
import env from "../config/env.js";

// User verify cheaker
export const verifyToken = async (req: Request, res: Response, next: NextFunction): Promise<Response | void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).send({ msg: 'Unauthorized!' })
    }
    const token = authHeader.split(" ")[1];
    if (!token) {
        return res.status(401).send({ msg: 'Unauthorized!' })
    }
    console.log(token);
    const JWKS = createRemoteJWKSet(new URL(`${env.CLIENT_URL}/api/auth/jwks`));
    try{
    const {payload} = await jwtVerify(token, JWKS);
    console.log(payload);
    next();
    }catch(error){
        console.error("Token verification failed:", error);
        return res.status(401).send({ msg: "Unauthorized!" })
    }
}