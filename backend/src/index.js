import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { routerApi } from "./routes/index.routes.js";
import { connectDB } from "./config/configDB.js";
import { createAdmin } from "./config/initialSetup.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

routerApi(app);

connectDB()
  .then(async () => {
    await createAdmin();

    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT}/api`);
    });
  })
  .catch((error) => {
    console.error("Error al iniciar el servidor:", error);
  });
