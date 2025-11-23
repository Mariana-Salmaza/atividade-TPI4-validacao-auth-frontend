require("dotenv").config();
const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const userModel = require("../model/userModel");
const hashPasswordAsync = require("../Bcrypt/hashPassword");

let bcrypt;
try {
  bcrypt = require("bcrypt");
} catch (err) {
  bcrypt = require("bcryptjs");
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

if (!JWT_SECRET) {
  console.error("FALTA JWT_SECRET no .env");
  process.exit(1);
}

router.post("/hash-teste", async (req, res) => {
  const senha = req.body && req.body.senha;
  const saltRounds = 10;

  if (!senha) {
    return res
      .status(400)
      .json({ error: 'Campo "senha" é obrigatório no corpo.' });
  }

  try {
    const hashSenha = await hashPasswordAsync(senha, saltRounds);
    res.status(200).json({ hash: hashSenha });
  } catch (err) {
    res.status(500).json({ error: "Erro ao gerar hash", details: err.message });
  }
});

router.post("/register", async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email e password são obrigatórios." });
  }

  if (userModel.findByUsername(username)) {
    return res.status(400).json({ error: "Username já está em uso." });
  }

  try {
    const passwordHash = await hashPasswordAsync(password, 10);
    const newUser = userModel.addUser({ username, email, passwordHash });

    res.status(201).json({
      mensagem: "Usuário criado com sucesso.",
      user: { id: newUser.id, username: newUser.username, role: newUser.role },
    });
  } catch (err) {
    console.error("Erro ao criar usuário:", err);
    res.status(500).json({ error: "Erro interno ao criar usuário." });
  }
});

router.post("/login", async (req, res) => {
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

    const token = jwt.sign(
      { userId: user.id, userRole: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      token,
      user: { id: user.id, username: user.username, role: user.role },
    });
  } catch (err) {
    console.error("Erro no /login:", err);
    return res.status(500).json({ message: "Erro interno no servidor." });
  }
});

module.exports = router;
