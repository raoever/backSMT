import { Router } from "express";
import User from "../models/User.js";
import { signToken } from "../middleware/auth.js";

const router = Router();

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res
        .status(400)
        .json({ message: "name, email e password são obrigatórios" });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(409).json({ message: "Email já registrado" });

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    const token = signToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "email e password são obrigatórios" });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ message: "Credenciais inválidas" });

    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ message: "Credenciais inválidas" });

    const token = signToken(user._id);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me (perfil)
router.get("/me", async (req, res, next) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer "))
      return res.status(401).json({ message: "Token ausente" });

    const token = auth.slice(7);
    const { default: jwt } = await import("jsonwebtoken");
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Token inválido ou expirado" });
    }

    const user = await User.findById(payload.sub).select("-passwordHash");
    if (!user)
      return res.status(404).json({ message: "Usuário não encontrado" });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/me (atualizar nome/email ou senha)
router.put("/me", async (req, res, next) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer "))
      return res.status(401).json({ message: "Token ausente" });

    const token = auth.slice(7);
    const { default: jwt } = await import("jsonwebtoken");
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Token inválido ou expirado" });
    }

    const updates = {};
    const { name, email, password } = req.body;
    if (name) updates.name = name;
    if (email) updates.email = email;
    if (password) updates.passwordHash = await User.hashPassword(password);

    const user = await User.findByIdAndUpdate(payload.sub, updates, {
      new: true,
    }).select("-passwordHash");
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/me (apagar conta)
router.delete("/me", async (req, res, next) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer "))
      return res.status(401).json({ message: "Token ausente" });

    const token = auth.slice(7);
    const { default: jwt } = await import("jsonwebtoken");
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Token inválido ou expirado" });
    }

    await User.findByIdAndDelete(payload.sub);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
