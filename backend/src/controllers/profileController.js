import bcrypt from "bcryptjs";
import { AppError } from "../utils/appError.js";
import {
  validatePasswordChange,
  validateProfileUpdate,
} from "../utils/validator.js";
import { buildUploadUrl, removeUpload } from "../utils/files.js";
import {
  findPasswordHashById,
  setAvatar,
  updateUserPassword,
  updateUserProfile,
} from "../models/userModel.js";

export async function getMyProfile(req, res) {
  res.json({ user: req.user });
}

export async function updateMyProfile(req, res) {
  const error = validateProfileUpdate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const user = await updateUserProfile({
    userId: req.user.id,
    name: req.body.name.trim(),
    phone: req.body.phone.trim(),
    designation: req.body.designation?.trim() || req.user.designation,
    alternatePhone: req.body.alternatePhone?.trim() || null,
  });

  res.json({ message: "Profile updated", user });
}

export async function updateAvatar(req, res) {
  if (!req.file) {
    throw new AppError("Choose an image to upload", 400);
  }

  const newPath = buildUploadUrl("avatars", req.file.filename);
  const oldPath = req.user.avatar_path;

  try {
    const user = await setAvatar(req.user.id, newPath);
    await removeUpload(oldPath);
    res.json({ message: "Profile picture updated", user });
  } catch (error) {
    await removeUpload(newPath);
    throw error;
  }
}

export async function deleteAvatar(req, res) {
  if (req.user.role !== "owner") {
    throw new AppError(
      "Profile picture is mandatory for user accounts and cannot be removed",
      400,
    );
  }

  const oldPath = req.user.avatar_path;
  const user = await setAvatar(req.user.id, null);
  await removeUpload(oldPath);
  res.json({ message: "Profile picture removed", user });
}

export async function changeMyPassword(req, res) {
  const error = validatePasswordChange(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const account = await findPasswordHashById(req.user.id);
  if (!account) {
    throw new AppError("User not found", 404);
  }

  const matches = await bcrypt.compare(
    req.body.currentPassword,
    account.password_hash,
  );
  if (!matches) {
    throw new AppError("Current password is incorrect", 400);
  }

  const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  await updateUserPassword(req.user.id, passwordHash);
  res.json({ message: "Password updated successfully" });
}
