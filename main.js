import express from "express";
import loginRouter from "./loginRoute.js";
import bookRouter from "./route.js";
import logger from "./middleware/logger.js";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authentication from "./middleware/verifyToken.js";
import compression from "compression";
dotenv.config();
const app = express();

app.use(compression());
app.use(express.json());
app.use(logger);
app.use(cookieParser());


app.use('/api', loginRouter);
app.use(authentication);
app.use('/api', bookRouter);

app.use((err, req,res,next) => {
  res.status(err.status || 500).json({ message: err.message || "Internal Server Error" });
});
app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
