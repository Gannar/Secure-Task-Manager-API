const Task = require("../models/Task");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");

exports.createTask = catchAsync(async (req, res, next) => {
  const { title, completed } = req.body;
  if (!title) return next(new AppError("Task title is required", 400));

  const task = await Task.create({
    title,
    completed: Boolean(completed),
    user: req.user._id,
  });

  res.status(201).json({ status: "success", data: { task } });
});

exports.getMyTasks = catchAsync(async (req, res) => {
  const tasks = await Task.find({ user: req.user._id }).sort("-createdAt");
  res.status(200).json({ status: "success", results: tasks.length, data: { tasks } });
});

exports.deleteMyTask = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  // Owner-only delete: filter by _id AND user
  const task = await Task.findOneAndDelete({ _id: id, user: req.user._id });

  if (!task) return next(new AppError("Task not found", 404));

  res.status(204).json({ status: "success", data: null });
});
