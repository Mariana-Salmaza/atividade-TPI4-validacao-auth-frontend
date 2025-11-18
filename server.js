require("dotenv").config();

const express = require("express");
const app = express();
const port = process.env.PORT || 3000;

const path = require("path");
const multer = require("multer");
const fs = require("fs");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const userModel = require("./model/userModel");
const hashPasswordAsync = require("./Bcrypt/hashPassword");

let bcrypt;
try {
  bcrypt = require("bcrypt");
} catch (err) {
  bcrypt = require("bcryptjs");
}

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

const createUploadDirectory = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Diretório ${dir} criado com sucesso.`);
  }
};

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "image/jpeg" || file.mimetype === "image/png") {
    cb(null, true);
  } else {
    cb(new Error("Apenas arquivos JPEG e PNG são permitidos"), false);
  }
};

const max_file_size = 5 * 1024 * 1024;

app.get("/", (req, res) => {
  res.send("Servidor de upload funcionando");
});

const storage = multer.diskStorage({
  destination: function (req, file, cd) {
    const uploadDirectory = "uploads/";
    createUploadDirectory(uploadDirectory);
    cd(null, uploadDirectory);
  },
  filename: function (req, file, cd) {
    cd(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: max_file_size,
    files: 10,
  },
});

app.post("/hash-teste", async (req, res) => {
  const senha = req.body && req.body.senha;
  const saltRounds = 10;

  if (!senha) {
    return res
      .status(400)
      .json({ error: 'Campo "senha" é obrigatório no corpo (JSON).' });
  }

  try {
    const hashSenha = await hashPasswordAsync(senha, saltRounds);
    res.status(200).json({ hash: hashSenha });
  } catch (err) {
    res.status(500).json({ error: "Erro ao gerar hash", details: err.message });
  }
});

app.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  console.log(username, email, password);

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email e password são obrigatórios." });
  }

  if (userModel.findByUsername(username)) {
    return res.status(400).json({ error: "Usuario já existe." });
  }

  const passwordHash = await hashPasswordAsync(password, 10);

  const newUser = userModel.addUser({ username, email, passwordHash });
  console.log(newUser);

  res.status(201).json({
    mensagem: "Usuário criado com sucesso.",
    user: { id: newUser.id, username: newUser.username },
  });
});

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

if (!JWT_SECRET) {
  console.error("FALTA JWT_SECRET no .env");
  process.exit(1);
}

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Informe username e password." });
    }

    const user = userModel.findByUsername(username);
    if (!user) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
    return res.status(200).json({ token });
  } catch (err) {
    console.error("Erro no /login:", err);
    return res.status(500).json({ message: "Erro interno no servidor." });
  }
});

function verificarToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) {
    return res.status(401).json({ message: "Token não fornecido." });
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({ message: "Formato do token inválido." });
  }

  const token = parts[1];
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "Token inválido ou expirado." });
    }
    an;
    req.userId = decoded.userId;
    next();
  });
}

const uploadFields = upload.fields([{ name: "meusArquivos", maxCount: 10 }]);

app.post("/upload", verificarToken, uploadFields, (req, res) => {
  console.log("Upload realizado por userId =", req.userId);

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

app.listen(port, () => {
  console.log(`Servidor está rodando na porta: ${port}`);
});
