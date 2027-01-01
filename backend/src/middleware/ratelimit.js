import rateLimit from "express-rate-limit";

export function createLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many requests, try again later" },
  });
}

const limit = Number(process.env.RESET_RATE_LIMIT || 5);
export const forgotLimiter = createLimiter(limit);
export const resetLimiter = createLimiter(limit);
