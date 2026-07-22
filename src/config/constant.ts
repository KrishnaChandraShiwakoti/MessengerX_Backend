import dotenv from "dotenv";
dotenv.config();

export const PORT = process.env.PORT || 8088;
export const MONGODB_URI = process.env.MONGODB_URI;

export const SECRET_KEY = process.env.SECRET_KEY;

// JSON array of RTCIceServer objects, e.g. [{"urls":"turn:example.com","username":"u","credential":"p"}].
// Falls back to a hardcoded public-STUN default (see config.service.ts) when unset.
export const ICE_SERVERS = process.env.ICE_SERVERS;

// Server-side only - never sent to the web or Flutter clients. Requests to
// Gemini are proxied through ai.service.ts so this key never leaves the backend.
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
