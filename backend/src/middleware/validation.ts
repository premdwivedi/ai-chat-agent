import { Request, Response, NextFunction } from 'express';
import { validationResult, body } from 'express-validator';

export const validateChatMessage = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isString()
    .withMessage('Message must be a string')
    .isLength({ max: 2000 })
    .withMessage('Message must be less than 2000 characters'),
  body('sessionId')
    .optional()
    .trim()
    .isString()
    .withMessage('Session ID must be a string')
    .isLength({ min: 1, max: 255 })
    .withMessage('Session ID must be between 1 and 255 characters'),
];

export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation error',
      details: errors.array(),
    });
  }
  next();
};

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An error occurred processing your request'
      : error.message;

  res.status(500).json({
    error: message,
  });
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404).json({
    error: 'Route not found',
  });
};
