import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { findByEmail } from "../models/userModel.js";
import { consumeToken, createResetToken } from "../models/passwordResetModel.js";
import { sendMail } from "../utils/mailer.js";
import { resetPasswordEmail } from "../utils/emailTemplates.js";
import { validateForgot, validateReset } from "../utils/validator.js";
import { AppError } from "../utils/appError.js";

const GENERIC_FORGOT_MESSAGE =
  "If an account matches that email, a reset link is on the way.";

export async function forgotPassword(req, res) {
  const error = validateForgot(req.body);
  if (error) throw new AppError(error, 400);

  const email = req.body.email.trim().toLowerCase();
  const user = await findByEmail(email);

  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const minutes = Number(process.env.RESET_TOKEN_MINUTES || 30);

    await createResetToken(user.id, tokenHash, minutes);

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(
      /\/+$/,
      "",
    );
    const link = `${clientUrl}/reset-password?token=${token}`;
    const { text, html } = resetPasswordEmail(link, minutes);
    await sendMail({
      to: user.email,
      subject: "Reset your Bizora password",
      text,
      html,
    });
  }

  res.json({ message: GENERIC_FORGOT_MESSAGE });
}

export async function resetPassword(req, res) {
  const error = validateReset(req.body);
  if (error) throw new AppError(error, 400);

  const tokenHash = crypto
    .createHash("sha256")
    .update(req.body.token)
    .digest("hex");
  const passwordHash = await bcrypt.hash(req.body.password, 10);

  const user = await consumeToken(tokenHash, passwordHash);
  if (!user) throw new AppError("Reset link is invalid or has expired", 400);

  res.json({ message: "Password updated. You can log in now." });
}
