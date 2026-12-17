import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { env, isProduction } from "./config/env.js";
import routes from "./routes/index.js";
import { notFound } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

// Behind Render's proxy, read the real client IP (needed for rate limiting)
if (isProduction) {
  app.set("trust proxy", 1);
}

app.use(helmet()); // adds security headers
app.use(cors({ origin: env.CLIENT_URL, credentials: true })); // only our frontend may call the API
app.use(express.json()); // read JSON sent by the frontend
app.use(cookieParser()); // read cookies (needed for login later)

if (!isProduction) {
  app.use(morgan("dev")); // print every request in the terminal
}

app.use("/api", routes); // all routes start with /api
app.use(notFound);
app.use(errorHandler);

export default app;