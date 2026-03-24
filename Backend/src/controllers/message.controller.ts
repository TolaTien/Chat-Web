import { Request, Response, NextFunction } from "express";
import Users from "../models/user.model";
import Messages from "../models/message.model";
import  { uploadStream } from "../middlewares/upload";
import { getReceiverSocketId, io } from "../config/socket";




class Message {

    // Lấy tất cả users để hiển thị trong Sidebar
    async getAllUsersForSidebar(req: Request, res: Response){
        try{
            const loggedId = req.user?.userId;
            const allUsers = await Users.find({ _id: { $ne: loggedId }}).select("-password");

            res.status(200).json(allUsers)
        }catch(err: any){
            console.log("Lấy dữ liệu người dùng thất bại", err);
            return res.status(500).json({ message: "Lỗi server" })
        }
    }


    // Lấy tin nhắn của cuộc trò chuyện
    async getMessages(req: Request, res: Response){
        try{
            const {id: userToChatId} = req.params;
            const myId = req.user?.userId;
            const messages = await Messages.find({
                $or: [
                    {senderId: myId, receiverId: userToChatId},
                    {senderId: userToChatId, receiverId: myId}
                ]
            })
            return res.status(200).json(messages);

        }catch(err: any){
            console.log("Lấy tin nhắn thất bại", err)
            return res.status(500).json({ message: "Lỗi server"})
        }
    }

    // Gửi tin nhắn
    async sendMessage(req: Request, res: Response){
        try{
            const myId = req.user?.userId;
            const {id: userToChatId} = req.params;
            const { text }  = req.body;


            let imageUrl;
            if(req.file){
                const image = await uploadStream(req.file?.buffer);
                imageUrl = image.secure_url;
            }

          

            const newMessage = new Messages({
                senderId: myId,
                receiverId: userToChatId,
                text,
                image: imageUrl 
            })

            await newMessage.save();
            const receiverSocketId = getReceiverSocketId(userToChatId as string);
            if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage);
            }
            
            return res.status(201).json(newMessage);
        }catch(err: any){
            console.log(err);
            return res.status(500).json({message: "Lỗi server"})
        }
    }



}

export default new Message();