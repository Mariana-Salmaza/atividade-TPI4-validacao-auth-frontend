const express = require("express");
const router = express.Router();
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const {
  verificarToken,
  verificarAdmin,
} = require("../middleware/authMiddleware");

const max_file_size = 5 * 1024 * 1024;
const uploadDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "image/jpeg" || file.mimetype === "image/png") {
    cb(null, true);
  } else {
    cb(new Error("Apenas arquivos JPEG e PNG são permitidos"), false);
  }
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: max_file_size,
    files: 10,
  },
});

const uploadFields = upload.fields([{ name: "meusArquivos", maxCount: 10 }]);

router.post("/upload", verificarToken, uploadFields, (req, res) => {
  if (!req.files || !req.files.meusArquivos) {
    return res.status(400).json({ erro: "Nenhum arquivo foi enviado" });
  }

  const arquivos = req.files.meusArquivos.map((file) => file.filename);
  res.status(200).json({
    mensagem: `Arquivos enviados com sucesso: ${arquivos.join(", ")}`,
    arquivos,
    userId: req.userId,
  });
});

router.delete("/:filename", verificarToken, verificarAdmin, (req, res) => {
  const { filename } = req.params;

  if (
    filename.includes("..") ||
    filename.includes("/") ||
    filename.includes("\\")
  ) {
    return res.status(400).json({ message: "Nome de arquivo inválido." });
  }

  const filePath = path.join(uploadDir, filename);

  fs.unlink(filePath, (err) => {
    if (err) {
      if (err.code === "ENOENT") {
        return res.status(404).json({ message: "Arquivo não encontrado." });
      }
      console.error("Erro ao deletar arquivo:", err);
      return res.status(500).json({ message: "Erro ao deletar arquivo." });
    }
    return res.status(200).json({ message: "Arquivo deletado com sucesso." });
  });
});

module.exports = router;
