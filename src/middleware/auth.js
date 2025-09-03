import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Token ausente" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token inválido ou expirado" });
  }
}

export function signToken(userId) {
  const opts = {};
  if (process.env.JWT_EXPIRES_IN) opts.expiresIn = process.env.JWT_EXPIRES_IN;
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    ...opts,
  });
}
