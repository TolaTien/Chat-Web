import express, {Application, Request, Response} from "express";
import "dotenv/config"
import path from "path";
import {connectDB} from "./config/connectDB";
import apiRouter from "./routes/index.routes"
import cors from "cors";
import cookieParser from "cookie-parser";
import {app, server} from "./config/socket";


const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser())
app.use(
  cors({
    origin: ["http://localhost:5173", "http://192.168.10.103:5173"],
    credentials: true
  })
);
app.use(apiRouter )
app.use("/uploads", express.static("uploads"))

if (process.env.NODE_ENV === "production") {
  const frontendPath = path.resolve(__dirname, "../../Frontend/dist");
  console.log("Serving static files from:", frontendPath);
  app.use(express.static(frontendPath));

  app.get("*splat", (req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
}

server.listen(PORT, "0.0.0.0", () =>{
    console.log(`Server is running ${PORT}`);
    connectDB()
});