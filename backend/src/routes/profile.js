import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import authenticate from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/", async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) return res.status(404).json({ message: "User not found" });

  res.json({
    profile: {
      id: user._id,
      name: user.name,
      email: user.email
    }
  });
});

router.patch("/", async (req, res) => {
  const updates = {};

  if (req.body.name !== undefined) {
    if (!req.body.name.trim()) {
      return res.status(400).json({ message: "Name cannot be empty" });
    }
    updates.name = req.body.name.trim();
  }

  if (req.body.email !== undefined) {
    if (!req.body.email.trim()) {
      return res.status(400).json({ message: "Email cannot be empty" });
    }

    const email = req.body.email.trim().toLowerCase();
    const existing = await User.findOne({
      email,
      _id: { $ne: req.user.id }
    });

    if (existing) {
      return res.status(409).json({ message: "Email is already in use" });
    }

    updates.email = email;
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No profile changes provided" });
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({
    profile: { id: user._id, name: user.name, email: user.email }
  });
});

router.put("/password", async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current and new passwords are required" });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: "New password must contain at least 8 characters" });
  }

  const user = await User.findById(req.user.id).select("+password");

  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.json({ message: "Password changed successfully" });
});

export default router;
