import { Request, Response, NextFunction } from "express";
import Users from "../models/user.model";
import Messages from "../models/message.model";
import  { uploadStream } from "../middlewares/upload";
import { getReceiverSocketId, io } from "../config/socket";




class Message {

    // Lấy tất cả bạn bè để hiển thị trong Sidebar
    async getAllUsersForSidebar(req: Request, res: Response){
        try{
            const loggedId = req.user?.userId;
            const user = await Users.findById(loggedId).populate("friends", "-password");

            if (!user) {
                return res.status(404).json({ message: "Người dùng không tồn tại" });
            }

            res.status(200).json(user.friends)
        }catch(err: any){
            console.log("Lấy danh sách bạn bè thất bại", err);
            return res.status(500).json({ message: "Lỗi server" })
        }
    }


    // Lấy tin nhắn của cuộc trò chuyện
    async getMessages(req: Request, res: Response){
        try{
            const {id: userToChatId} = req.params;
            const myId = req.user?.userId;

            // Kiểm tra xem có phải là bạn bè không
            const currentUser = await Users.findById(myId);
            if (!currentUser?.friends.includes(userToChatId as any)) {
                return res.status(403).json({ message: "Bạn chỉ có thể xem tin nhắn của bạn bè" });
            }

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

            // Kiểm tra xem có phải là bạn bè không
            const currentUser = await Users.findById(myId);
            if (!currentUser?.friends.includes(userToChatId as any)) {
                return res.status(403).json({ message: "Bạn chỉ có thể gửi tin nhắn cho bạn bè" });
            }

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