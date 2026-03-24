import express, {Application, Request, Response} from "express";
import "dotenv/config"
import path from "path";
import {connectDB} from "./config/connectDB";
import apiRouter from "./routes/index.routes"
import cors from "cors";
import cookieParser from "cookie-parser";
import {app, server} from "./config/socket";


const PORT = process.env.PORT;
const __dirname = path.resolve();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser())
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true
  })
);
app.use(apiRouter )
app.use("/uploads", express.static("uploads"))
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../Frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../Frontend", "dist", "index.html"));
  });
}

server.listen(PORT, () =>{
    console.log(`Server is running ${PORT}`);
    connectDB()
})