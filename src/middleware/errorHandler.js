module.exports = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Mongoose duplicate key
  if (err.code === 11000) {
    return res.status(400).json({
      status: "fail",
      message: "Duplicate field value. Please use another value.",
    });
  }

  // Mongoose validation
  if (err.name === "ValidationError") {
    return res.status(400).json({
      status: "fail",
      message: err.message,
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({ status: "fail", message: "Unauthorized" });
  }

  // Operational vs unknown
  res.status(statusCode).json({
    status: err.status || "error",
    message: err.isOperational ? err.message : "Something went wrong",
  });
};
