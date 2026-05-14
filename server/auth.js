const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function getUserFromAuthHeader(authHeader, users) {
  if (!authHeader) return null;
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return null;
  try {
    const decoded = verifyToken(parts[1]);
    const userId = decoded.sub;
    return users.find((u) => u.id === userId) ?? null;
  } catch {
    return null;
  }
}

async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

module.exports = {
  signToken,
  getUserFromAuthHeader,
  hashPassword,
  verifyPassword,
};

