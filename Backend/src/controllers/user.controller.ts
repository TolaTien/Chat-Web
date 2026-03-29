import { Request, Response, NextFunction } from "express";
import Users from "../models/user.model";
import bcrypt, { compareSync } from "bcrypt";
import { createToken, createRefreshToken } from "../services/jwt";
import cloudinary from "../config/cloudinary";
import { uploadStream } from "../middlewares/upload";
import { getReceiverSocketId, io } from "../config/socket";



class User {

    // Đăng ký
    async register(req: Request, res: Response) {
        try{

        const { fullName, userName, email, password } = req.body;
        if(password.length < 6) {
            return res.status(400).json({ message: "Mật khẩu phải ít nhất 6 kí tự"})
        }
        const user = await Users.findOne({ $or: [{email}, {userName}]})

        if(user){
            if(user.email === email){
                return res.status(400).json({ message: "Email đã tồn tại!"})
            }
            if(user.userName === userName){
                return res.status(400).json({ message: "Tài khoản đã tồn tại!"})
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashPassword = await bcrypt.hash(password, salt);
        const newUser = await Users.create({
            fullName,
            userName,
            email,
            password: hashPassword
        })

        const token = createToken({ userId: newUser._id.toString()});
        const refreshToken = createRefreshToken({ userId: newUser._id.toString()});

        res.cookie("token", token, {httpOnly: true, maxAge: 15 * 60 * 1000, sameSite: "strict"});
        res.cookie("refreshtoken", refreshToken, {httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: "strict"});

        await newUser.save();

        return res.status(200).json({newUser, token, refreshToken})


        }catch(err: any){
            return res.status(400).json({
                message: "Tạo tài khoản không thành công!",
                error: err.message
            });
        }
    }

    //Đăng nhập
    async login(req: Request, res: Response){
        try{
            const { email, password } = req.body;
            const user = await Users.findOne({email});

            if(!user || (! await bcrypt.compare(password, user.password))){
                return res.status(400).json({message: "Mật khẩu hoặc tài khoản không chính xác"})
            }
            const token = createToken({ userId: user._id.toString()});
            const refreshToken = createRefreshToken({ userId: user._id.toString()});

            res.cookie("token", token, {httpOnly: true, maxAge: 15 * 60 * 1000, sameSite: "strict"});
            res.cookie("refreshtoken", refreshToken, {httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: "strict"});

            return res.status(200).json({message: "Đăng nhập thành công", data: {user}, token, refreshToken })
            

        }catch(err: any){
            console.log("Đăng nhập thất bại", err.message)
            return res.status(500).json({message: "Lỗi server"})
        }
    }

    // Đăng xuất
    async logout(req: Request, res: Response){
        try{
            res.clearCookie("token", {httpOnly: true, sameSite: 'strict'});
            res.clearCookie("refreshtoken", {httpOnly: true, sameSite: 'strict'});

            return res.status(200).json({message: "Đăng xuất thành công"});
        }catch(err: any){
            console.log("Đăng xuất thất bại", err.message);
            return res.status(500).json({message: "Lỗi server"});

        }
    }

    //upload profile
        async updateProfile(req: Request, res: Response){
            try{
                
                const userId = req.user?.userId;

                if( !req.file ){
                    return res.status(400).json({message: "Hãy tải ảnh lên ảnh của bạn!"})
                }

                if (!req.file.mimetype.startsWith("image")) {
                return res.status(400).json({
                    message: "Vui lòng chỉ tải lên ảnh"
                });
                }

                const upload = await uploadStream(req.file.buffer)
                const updateUser = await Users.findByIdAndUpdate(userId, {avt: upload.secure_url}, { returnDocument: 'after' });
                return res.status(200).json({message: "Cập nhật ảnh đại diện thành công!", data: updateUser});
            }catch(err: any){
                console.log("Cập nhật ảnh đại diện thất bại",err);
                return res.status(500).json({message: "Lỗi server"})
            }
        }
    


    //getuser
    async getUser(req: Request, res: Response) {
        try{
            const userId = req.user?.userId;
            const user = await Users.findOne({ _id: userId });
            if(!user){
                return res.status(400).json({message: "User không tồn tại!"});
            }
            const nameUser = user?.fullName
            return res.status(200).json({message: "Lấy user thành công", data: nameUser})
        }catch(err){
            return res.status(400).json({message: "Lỗi server"})
        }

    }

    async checkAuth(req: Request, res: Response) {
        try {
            const userId = req.user?.userId;

            const user = await Users.findById(userId).select("-password");

            return res.status(200).json(user);
        } catch (err) {
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Tìm kiếm người dùng theo userName
    async searchUsers(req: Request, res: Response) {
        try {
            const { userName } = req.query;
            const myId = req.user?.userId;

            if (!userName) {
                return res.status(400).json({ message: "Vui lòng nhập tên người dùng để tìm kiếm" });
            }
            const searchTerm = String(Array.isArray(userName) ? userName[0] : userName);  
            const users = await Users.find({
                userName: { $regex: searchTerm, $options: "i" },
                _id: { $ne: myId }
            }).select("fullName userName avt _id friends friendRequests");

            return res.status(200).json(users);
        } catch (err: any) {
            console.log("Tìm kiếm người dùng thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Gửi lời mời kết bạn
    async sendFriendRequest(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const { friendId } = req.body;

            if (myId === friendId) {
                return res.status(400).json({ message: "Bạn không thể kết bạn với chính mình" });
            }

            const user = await Users.findById(myId);
            const friend = await Users.findById(friendId);

            if (!user || !friend) {
                return res.status(404).json({ message: "Người dùng không tồn tại" });
            }

            if (user.friends.includes(friendId)) {
                return res.status(400).json({ message: "Đã là bạn bè" });
            }

            if (friend.friendRequests.includes(myId as any)) {
                return res.status(400).json({ message: "Đã gửi lời mời trước đó" });
            }

            friend.friendRequests.push(myId as any);
            await friend.save();

            // Emit socket event to the receiver
            const receiverSocketId = getReceiverSocketId(friendId);
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("newFriendRequest", user);
            }

            return res.status(200).json({ message: "Gửi lời mời kết bạn thành công" });
        } catch (err: any) {
            console.log("Gửi lời mời kết bạn thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Chấp nhận lời mời kết bạn
    async acceptFriendRequest(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const { friendId } = req.body;

            const user = await Users.findById(myId);
            const friend = await Users.findById(friendId);

            if (!user || !friend) {
                return res.status(404).json({ message: "Người dùng không tồn tại" });
            }

            if (!user.friendRequests.includes(friendId as any)) {
                return res.status(400).json({ message: "Không tìm thấy lời mời kết bạn này" });
            }

            // Xóa khỏi danh sách chờ
            user.friendRequests = user.friendRequests.filter(id => id.toString() !== friendId);
            
            // Thêm vào danh sách bạn bè của cả 2
            user.friends.push(friendId as any);
            friend.friends.push(myId as any);

            await user.save();
            await friend.save();

            // Emit socket event to the original sender
            const senderSocketId = getReceiverSocketId(friendId);
            if (senderSocketId) {
                io.to(senderSocketId).emit("friendRequestAccepted", user);
            }

            return res.status(200).json({ message: "Đã chấp nhận kết bạn" });
        } catch (err: any) {
            console.log("Chấp nhận kết bạn thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Từ chối lời mời kết bạn
    async rejectFriendRequest(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const { friendId } = req.body;

            const user = await Users.findById(myId);
            if (!user) return res.status(404).json({ message: "Người dùng không tồn tại" });

            user.friendRequests = user.friendRequests.filter(id => id.toString() !== friendId);
            await user.save();

            return res.status(200).json({ message: "Đã từ chối lời mời" });
        } catch (err: any) {
            console.log("Từ chối kết bạn thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Lấy danh sách lời mời kết bạn
    async getFriendRequests(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const user = await Users.findById(myId).populate("friendRequests", "fullName userName avt _id");
            
            if (!user) return res.status(404).json({ message: "Người dùng không tồn tại" });

            return res.status(200).json(user.friendRequests);
        } catch (err: any) {
            console.log("Lấy danh sách lời mời thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Lấy danh sách bạn bè
    async getFriends(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const user = await Users.findById(myId).populate("friends", "fullName userName avt _id");

            if (!user) return res.status(404).json({ message: "Người dùng không tồn tại" });

            return res.status(200).json(user.friends);
        } catch (err: any) {
            console.log("Lấy danh sách bạn bè thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

    // Xóa kết bạn
    async unfriend(req: Request, res: Response) {
        try {
            const myId = req.user?.userId;
            const { friendId } = req.body;

            const user = await Users.findById(myId);
            const friend = await Users.findById(friendId);

            if (!user || !friend) {
                return res.status(404).json({ message: "Người dùng không tồn tại" });
            }

            user.friends = user.friends.filter(id => id.toString() !== friendId);
            friend.friends = friend.friends.filter(id => id.toString() !== myId);

            await user.save();
            await friend.save();

            return res.status(200).json({ message: "Đã xóa kết bạn" });
        } catch (err: any) {
            console.log("Xóa kết bạn thất bại", err.message);
            return res.status(500).json({ message: "Lỗi server" });
        }
    }

}


export default new User()