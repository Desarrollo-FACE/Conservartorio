import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { PORT } from "./config/configEnv.js";
import { routerApi } from "./routes/index.routes.js";
import { connectDB } from "./config/configDB.js";
import { createAdmin } from "./config/initialSetup.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

routerApi(app);

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath, { extensions: ["html"] }));
  app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

connectDB()
  .then(async () => {
    await createAdmin();

    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Error al iniciar el servidor:", error);
  });
