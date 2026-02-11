const jwt = require("jsonwebtoken");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

const User = require("../models/User");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const sendJwtCookie = (res, token) => {
  const isProd = process.env.NODE_ENV === "production";

  res.cookie("jwt", token, {
    httpOnly: true,
    secure: isProd, // true in production (HTTPS)
    sameSite: isProd ? "none" : "lax", // "none" if cross-site cookies
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// ---------- Local JWT auth ----------
exports.signup = catchAsync(async (req, res, next) => {
  const { email, password, name } = req.body;
  if (!email || !password) return next(new AppError("Email and password are required", 400));

  const existing = await User.findOne({ email });
  if (existing) return next(new AppError("Email already in use", 400));

  const user = await User.create({ email, password, name, provider: "local" });

  const token = signToken(user._id);
  sendJwtCookie(res, token);

  res.status(201).json({
    status: "success",
    data: { user: { id: user._id, email: user.email, name: user.name } },
  });
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) return next(new AppError("Email and password are required", 400));

  const user = await User.findOne({ email }).select("+password");
  if (!user || user.provider !== "local") return next(new AppError("Invalid credentials", 401));

  const ok = await user.correctPassword(password, user.password);
  if (!ok) return next(new AppError("Invalid credentials", 401));

  const token = signToken(user._id);
  sendJwtCookie(res, token);

  res.status(200).json({
    status: "success",
    data: { user: { id: user._id, email: user.email, name: user.name } },
  });
});

exports.logout = (req, res) => {
  res.cookie("jwt", "", { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ status: "success" });
};

// ---------- Google OAuth ----------
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL, // e.g. /api/auth/google/callback
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        const googleId = profile.id;
        const name = profile.displayName;

        let user = await User.findOne({ googleId });
        if (!user) {
          // If same email exists locally, you can either link or block.
          // We'll "link" if found.
          const existingByEmail = email ? await User.findOne({ email }) : null;

          if (existingByEmail) {
            existingByEmail.googleId = googleId;
            existingByEmail.provider = "google";
            if (!existingByEmail.name) existingByEmail.name = name;
            user = await existingByEmail.save();
          } else {
            user = await User.create({
              email,
              name,
              googleId,
              provider: "google",
            });
          }
        }

        done(null, user);
      } catch (e) {
        done(e);
      }
    }
  )
);

// Not using sessions for JWT-cookie approach
exports.googleStart = passport.authenticate("google", {
  session: false,
  scope: ["profile", "email"],
});

exports.googleCallback = passport.authenticate("google", {
  session: false,
  failureRedirect: `${process.env.CLIENT_ORIGIN}/login?error=google`,
});

exports.googleSuccess = (req, res) => {
  // req.user is set by passport
  const token = signToken(req.user._id);
  sendJwtCookie(res, token);

  // Redirect to frontend (or respond JSON if you prefer)
  res.redirect(`${process.env.CLIENT_ORIGIN}/tasks`);
};
