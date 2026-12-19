import { Router } from "express";
import Task from "../models/Task.js";
import authenticate from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// List, search and filter only the authenticated user's tasks.
router.get("/", async (req, res) => {
  const filter = { user: req.user.id };
  const { status, priority, q } = req.query;

  if (status === "pending") filter.completed = false;
  if (status === "completed") filter.completed = true;

  if (status === "overdue") {
    filter.completed = false;
    filter.dueDate = { $lt: new Date() };
  }

  if (status === "upcoming") {
    filter.completed = false;
    filter.dueDate = { $gte: new Date() };
  }

  if (priority) {
    if (!["Low", "Medium", "High"].includes(priority)) {
      return res.status(400).json({ message: "Invalid priority" });
    }
    filter.priority = priority;
  }

  if (q?.trim()) {
    const search = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [
      { title: search },
      { description: search }
    ];
  }

  const tasks = await Task.find(filter).sort({ dueDate: 1, createdAt: -1 });
  res.json({ tasks });
});

// Change task status: complete or reopen.
router.patch("/:id/status", async (req, res) => {
  if (typeof req.body.completed !== "boolean") {
    return res.status(400).json({ message: "A boolean completed value is required" });
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { completed: req.body.completed } },
    { new: true, runValidators: true }
  );

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ task });
});

// Create a personal task.
router.post("/", async (req, res) => {
  const { title, description, priority, dueDate } = req.body;

  if (!title?.trim() || !dueDate || Number.isNaN(Date.parse(dueDate))) {
    return res.status(400).json({ message: "A title and valid due date/time are required" });
  }

  if (priority && !["Low", "Medium", "High"].includes(priority)) {
    return res.status(400).json({ message: "Invalid priority" });
  }

  const task = await Task.create({
    user: req.user.id,
    title: title.trim(),
    description: description || "",
    priority: priority || "Medium",
    dueDate: new Date(dueDate)
  });

  res.status(201).json({ task });
});

// Read one task, only if it belongs to the current user.
router.get("/:id", async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ task });
});

// Edit task details, without allowing ownership changes.
router.patch("/:id", async (req, res) => {
  const allowedFields = ["title", "description", "priority", "dueDate"];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (updates.title !== undefined) {
    if (!updates.title.trim()) {
      return res.status(400).json({ message: "Title cannot be empty" });
    }
    updates.title = updates.title.trim();
  }

  if (updates.dueDate !== undefined) {
    if (!updates.dueDate || Number.isNaN(Date.parse(updates.dueDate))) {
      return res.status(400).json({ message: "Invalid due date/time" });
    }
    updates.dueDate = new Date(updates.dueDate);
  }

  if (updates.priority !== undefined &&
      !["Low", "Medium", "High"].includes(updates.priority)) {
    return res.status(400).json({ message: "Invalid priority" });
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No valid task fields provided" });
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ task });
});

// Delete only the authenticated user's task.
router.delete("/:id", async (req, res) => {
  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id
  });

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ message: "Task deleted successfully" });
});

export default router;
