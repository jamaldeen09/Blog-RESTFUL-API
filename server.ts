import express, { Application } from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { authRouter } from "./routers/authRouter.js";
import { blogRouter } from "./routers/blogRouter.js";
import { commentRouter } from "./routers/commentRouter.js";
import { User } from "./models/User.js";
import { Blog } from "./models/Blog.js";
import { Comment } from "./models/Comment.js";



dotenv.config();

// essentials
const PORT: string | number = process.env.PORT! || 4000;
const URI: string = process.env.MONGO_URI!;
const app: Application = express();

app.use(express.json());
app.use(cookieParser());

// routers
app.use("/api", authRouter)
app.use("/api", blogRouter)
app.use("/api", commentRouter)

mongoose
  .connect(URI)
  .then(async() => {

  
    console.log("Database connected successfully");

  
    app.listen(PORT, () =>
      console.log(`Server is being listened to on: http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error(`Mongo db error: ${err}`);
  });
