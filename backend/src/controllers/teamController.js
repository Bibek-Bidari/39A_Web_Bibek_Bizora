import bcrypt from "bcryptjs";
import { AppError } from "../utils/appError.js";
import {
  validateRoleUpdate,
  validateTeamMember,
} from "../utils/validator.js";
import {
  createTeamMember,
  findBusinessUserById,
  findBusinessUsers,
  findByEmail,
  updateUserRole,
} from "../models/userModel.js";

function parseUserId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid user id", 400);
  }
  return id;
}

export async function getTeam(req, res) {
  const members = await findBusinessUsers(req.user.business_id);
  res.json({ members });
}

export async function addTeamMember(req, res) {
  const error = validateTeamMember(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const email = req.body.email.trim().toLowerCase();
  const existing = await findByEmail(email);
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const member = await createTeamMember({
    businessId: req.user.business_id,
    branchId: req.user.branch_id,
    name: req.body.name.trim(),
    email,
    phone: req.body.phone.trim(),
    passwordHash,
    role: req.body.role.trim(),
  });

  res.status(201).json({ message: "Team member added", member });
}

export async function changeTeamRole(req, res) {
  const userId = parseUserId(req.params.id);
  if (userId === req.user.id) {
    throw new AppError("You cannot change your own owner role", 400);
  }

  const error = validateRoleUpdate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const target = await findBusinessUserById(userId, req.user.business_id);
  if (!target) {
    throw new AppError("Team member not found", 404);
  }

  if (target.role === "owner") {
    throw new AppError("Owner role cannot be reassigned", 400);
  }

  const member = await updateUserRole({
    userId,
    businessId: req.user.business_id,
    role: req.body.role.trim(),
  });

  res.json({ message: "Team member role updated", member });
}
