import mongoose  from "mongoose";

const MONGODB_URL = process.env.MONGODB_URI;

export const connectDB = async () => {
    if (!MONGODB_URL) {
        console.error("MongoDB connection error: MONGODB_URI is not configured");
        return;
    }

    try {
        await mongoose.connect(MONGODB_URL)
        console.log("MongoDB connected!")
    }catch(err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(
            "MongoDB connection error:",
            message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[REDACTED_MONGODB_URI]")
        );

    }
}