import { Request, Response, NextFunction } from "express";
import { createToken, verifyToken } from "../services/jwt";

export const authUser = async (req: Request, res: Response, next: NextFunction) => {
    try{
        const token = req.cookies.token;
        if(!token){
            return res.status(401).json({message: "Vui lòng đăng nhập"});
        }
        const data  = verifyToken(token);
        if(!data){
            return res.status(401).json({message: "Token đã hết hạn"});
        }
        req.user = data;
        return next();
    }catch(err: any){
        try{
            const refreshToken = req.cookies.refreshtoken;

            if (!refreshToken) {
                return res.status(401).json({ message: "Hết phiên đăng nhập" });
            }

            const decoded = verifyToken(refreshToken);
            const newAccessToken = createToken({
                userId: decoded.userId,
            });

            res.cookie("token", newAccessToken, { httpOnly: true, sameSite: "strict"});

            req.user = decoded;
            return next();
        }catch(err){
            console.log(err)
            return res.status(401).json({message: "Hết phiên đăng nhập"});
        }
    }
}