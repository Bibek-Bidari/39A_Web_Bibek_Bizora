import bcrypt from "bcryptjs";
import { AppError } from "../utils/appError.js";
import {
  validateRoleUpdate,
  validateTeamMember,
  validateTeamMemberUpdate,
} from "../utils/validator.js";
import {
  buildUploadUrl,
  removeMulterFile,
  removeUpload,
} from "../utils/files.js";
import {
  createTeamMember,
  deleteTeamMember,
  findBusinessUserById,
  findBusinessUsers,
  findByEmail,
  updateTeamMember,
  updateUserActiveStatus,
  updateUserRole,
} from "../models/userModel.js";

function parseUserId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid user id", 400);
  }
  return id;
}

async function getMutableTeamMember(req) {
  const userId = parseUserId(req.params.id);
  if (userId === req.user.id) {
    throw new AppError("You cannot modify your own owner account", 400);
  }

  const target = await findBusinessUserById(userId, req.user.business_id);
  if (!target) {
    throw new AppError("Team member not found", 404);
  }

  if (target.role === "owner") {
    throw new AppError("Owner account cannot be modified or deleted", 400);
  }

  return target;
}

export async function getTeam(req, res) {
  const members = await findBusinessUsers(req.user.business_id);
  res.json({ members });
}

export async function addTeamMember(req, res) {
  const error = validateTeamMember(req.body);
  if (error) {
    removeMulterFile(req.file);
    throw new AppError(error, 400);
  }

  // Profile picture is mandatory for non-admin user accounts (accountant & staff)
  if (!req.file) {
    throw new AppError(
      "Profile picture is mandatory for user accounts (accountant and staff)",
      400,
    );
  }

  const email = req.body.email.trim().toLowerCase();
  const existing = await findByEmail(email);
  if (existing) {
    removeMulterFile(req.file);
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const avatarPath = buildUploadUrl("avatars", req.file.filename);

  try {
    const member = await createTeamMember({
      businessId: req.user.business_id,
      branchId: req.user.branch_id,
      name: req.body.name.trim(),
      email,
      phone: req.body.phone.trim(),
      passwordHash,
      role: req.body.role.trim(),
      avatarPath,
    });

    res.status(201).json({ message: "Team member added", member });
  } catch (err) {
    removeMulterFile(req.file);
    throw err;
  }
}

export async function changeTeamRole(req, res) {
  const target = await getMutableTeamMember(req);

  const error = validateRoleUpdate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const member = await updateUserRole({
    userId: target.id,
    businessId: req.user.business_id,
    role: req.body.role.trim(),
  });

  res.json({ message: "Team member role updated", member });
}

export async function editTeamMember(req, res) {
  let target;
  try {
    target = await getMutableTeamMember(req);
  } catch (err) {
    removeMulterFile(req.file);
    throw err;
  }

  const error = validateTeamMemberUpdate(req.body);
  if (error) {
    removeMulterFile(req.file);
    throw new AppError(error, 400);
  }

  if (!req.file && !target.avatar_path) {
    throw new AppError(
      "Profile picture is mandatory for user accounts",
      400,
    );
  }

  const newAvatarPath = req.file
    ? buildUploadUrl("avatars", req.file.filename)
    : undefined;

  const member = await updateTeamMember({
    userId: target.id,
    businessId: req.user.business_id,
    name: req.body.name.trim(),
    phone: req.body.phone.trim(),
    role: req.body.role.trim(),
    avatarPath: newAvatarPath,
  });

  if (newAvatarPath && target.avatar_path) {
    await removeUpload(target.avatar_path);
  }

  res.json({ message: "Team member updated", member });
}

export async function toggleTeamStatus(req, res) {
  const target = await getMutableTeamMember(req);

  if (typeof req.body?.isActive !== "boolean") {
    throw new AppError("isActive boolean is required", 400);
  }

  const member = await updateUserActiveStatus({
    userId: target.id,
    businessId: req.user.business_id,
    isActive: req.body.isActive,
  });

  res.json({
    message: member.is_active
      ? "Team member activated"
      : "Team member deactivated",
    member,
  });
}

export async function removeTeamMember(req, res) {
  const target = await getMutableTeamMember(req);
  const deleted = await deleteTeamMember(target.id, req.user.business_id);
  if (deleted?.avatar_path) {
    await removeUpload(deleted.avatar_path);
  }

  res.json({ message: "Team member deleted", member: deleted });
}
