import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';

const globalErrorHandler: ErrorRequestHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';

    if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    } else if (err.code === 11000) {
        statusCode = 409;
        const fields = Object.keys(err.keyValue ?? {}).join(', ');
        message = fields
            ? `Duplicate value for ${fields}.`
            : 'Duplicate key error.';
    } else if (err.name === 'ValidationError') {
        statusCode = 400;
        message = Object.values(err.errors ?? {})
            .map((e: any) => e.message)
            .join(', ') || 'Validation failed.';
    }

    res.status(statusCode).json({
        success: false,
        message,
    });
};

export default globalErrorHandler;
