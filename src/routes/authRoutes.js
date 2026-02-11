const express = require("express");
const rateLimit = require("express-rate-limit");
const passport = require("passport");
const authController = require("../controllers/authController");

const router = express.Router();

// Rate limit for login
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { status: "fail", message: "Too many login attempts. Try again later." },
});

router.post("/signup", authController.signup);
router.post("/login", loginLimiter, authController.login);
router.post("/logout", authController.logout);

// Google OAuth
router.get("/google", authController.googleStart);
router.get("/google/callback", authController.googleCallback, authController.googleSuccess);

module.exports = router;
