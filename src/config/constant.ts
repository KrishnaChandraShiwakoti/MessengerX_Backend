import dotenv from "dotenv";
dotenv.config();

export const PORT = process.env.PORT || 8088;
export const MONGODB_URI = process.env.MONGODB_URI;

export const SECRECT_KEY = process.env.SECRECT_KEY;
