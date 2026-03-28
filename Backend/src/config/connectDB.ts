import mongoose  from "mongoose";

const MONGODB_URL = process.env.MONGODB_URI as string

export const connectDB = async () => {
    try {
        await mongoose.connect(MONGODB_URL)
        console.log("MongoDB connected!")
    }catch(err) {
        console.log(MONGODB_URL)
        console.log("MongoDB connection error: ", err)

    }
}