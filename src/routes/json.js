import { Router } from "express";
import multer from "multer";
import JsonDoc from "../models/JsonDoc.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1 * 1024 * 1024 },
});

// Helper: parse JSON safely
function parseJsonBuffer(buf) {
  try {
    return JSON.parse(buf.toString("utf8"));
  } catch {
    const err = new Error("Arquivo não é um JSON válido");
    err.status = 400;
    throw err;
  }
}

// CREATE via arquivo (multipart) OU corpo JSON direto
// POST /api/json
router.post("/", requireAuth, upload.single("file"), async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ message: "title é obrigatório" });

    let data;
    if (req.file) {
      data = parseJsonBuffer(req.file.buffer);
    } else if (req.body.data) {
      if (typeof req.body.data === "string") data = JSON.parse(req.body.data);
      else data = req.body.data; // já é objeto
    } else {
      return res
        .status(400)
        .json({
          message: 'Envie um arquivo JSON em "file" ou um campo "data"',
        });
    }

    const doc = await JsonDoc.create({ owner: req.user.id, title, data });
    res.status(201).json(doc);
  } catch (err) {
    if (err instanceof SyntaxError) err.status = 400;
    next(err);
  }
});

// LIST do usuário
// GET /api/json
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const docs = await JsonDoc.find({ owner: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

// READ por id
// GET /api/json/:id
router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const doc = await JsonDoc.findOne({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!doc)
      return res.status(404).json({ message: "Documento não encontrado" });
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

// UPDATE
// PUT /api/json/:id
router.put(
  "/:id",
  requireAuth,
  upload.single("file"),
  async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.title) updates.title = req.body.title;

      if (req.file) {
        updates.data = parseJsonBuffer(req.file.buffer);
      } else if (req.body.data) {
        updates.data =
          typeof req.body.data === "string"
            ? JSON.parse(req.body.data)
            : req.body.data;
      }

      const doc = await JsonDoc.findOneAndUpdate(
        { _id: req.params.id, owner: req.user.id },
        updates,
        { new: true }
      );
      if (!doc)
        return res.status(404).json({ message: "Documento não encontrado" });
      res.json(doc);
    } catch (err) {
      if (err instanceof SyntaxError) err.status = 400;
      next(err);
    }
  }
);

// DELETE
// DELETE /api/json/:id
router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const deleted = await JsonDoc.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!deleted)
      return res.status(404).json({ message: "Documento não encontrado" });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
