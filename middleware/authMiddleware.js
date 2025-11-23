require("dotenv").config();
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error("FALTA JWT_SECRET no .env");
  process.exit(1);
}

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

    req.userId = decoded.userId;
    req.userRole = decoded.userRole;
    next();
  });
}

function verificarAdmin(req, res, next) {
  if (req.userRole !== "admin") {
    return res
      .status(403)
      .json({ message: "Acesso permitido apenas para administradores." });
  }
  next();
}

module.exports = {
  verificarToken,
  verificarAdmin,
};
