import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import routes from "./routes/index.js";

export const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);
