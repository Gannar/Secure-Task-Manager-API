const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const xss = require("xss-clean");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const globalErrorHandler = require("./middleware/errorHandler");
const AppError = require("./utils/AppError");

const app = express();

// Security headers
app.use(helmet());

// Logging
app.use(morgan("dev"));

// Body & cookies
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Sanitization
app.use(mongoSanitize());
app.use(xss());

// CORS (adjust origin for your frontend)
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
  })
);

// Basic rate limit (global)
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
  })
);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

// 404
app.all("*", (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl}`, 404));
});

// Error handler
app.use(globalErrorHandler);

module.exports = app;
