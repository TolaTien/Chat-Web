import { Router } from "express";
import Message from "../controllers/message.controller";
import {authUser} from "../middlewares/auth"
import upload from "../middlewares/upload";

const messageRouters: Router = Router();

messageRouters.get("/getUsers",authUser , Message.getAllUsersForSidebar);
messageRouters.get("/getMessages/:id", authUser, Message.getMessages)
messageRouters.post("/send/:id", authUser, upload.single("image"), Message.sendMessage)

export default messageRouters;