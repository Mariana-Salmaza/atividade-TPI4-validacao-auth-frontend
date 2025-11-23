require("dotenv").config();

const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const authRoutes = require("./routes/auth");
const fileRoutes = require("./routes/file");

app.use("/auth", authRoutes);
app.use("/file", fileRoutes);

app.get("/", (req, res) => {
  res.send("Servidor rodando com RBAC + upload.");
});

app.listen(port, () => {
  console.log(`Servidor está rodando na porta: ${port}`);
});
