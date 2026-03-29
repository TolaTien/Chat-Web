import User from "../controllers/user.controller";
import { authUser } from "../middlewares/auth";
import { Router } from "express";
import upload from "../middlewares/upload"

const userRouters: Router = Router();

userRouters.post('/register', User.register)
userRouters.get('/getUser',authUser, User.getUser)
userRouters.post('/login', User.login);
userRouters.post('/logout', authUser, User.logout);
userRouters.put('/upload', authUser, upload.single("avatar") , User.updateProfile)
userRouters.get('/check', authUser, User.checkAuth)

// Các route cho tính năng kết bạn
userRouters.get('/search', authUser, User.searchUsers);
userRouters.post('/friend-request', authUser, User.sendFriendRequest);
userRouters.post('/accept-request', authUser, User.acceptFriendRequest);
userRouters.post('/reject-request', authUser, User.rejectFriendRequest);
userRouters.get('/friend-requests', authUser, User.getFriendRequests);
userRouters.get('/friends', authUser, User.getFriends);
userRouters.post('/unfriend', authUser, User.unfriend);

export default userRouters;