import express, { Application } from "express"
import mongoose from "mongoose"
import dotenv from "dotenv"
import cookieParser from "cookie-parser"
import { authRouter } from "./routers/authRouter.js"
import { projectRouter } from "./routers/projectRouter.js"
import { taskRouter } from "./routers/taskRouter.js"
import { Task } from "./models/Task.js"

dotenv.config()

const PORT: string | number = process.env.PORT! || 4000
const URL: string = process.env.MONGO_URL!
const app: Application = express();

app.use(express.json())
app.use(cookieParser())

// routers
app.use("/api", authRouter)
app.use("/api", projectRouter)
app.use("/api", taskRouter)

mongoose.connect(URL).then(async () => {
  console.log("Database connected successfully")

  // await Task.deleteMany()
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`)
  })
}).catch((err) => {
  console.error(err)
})