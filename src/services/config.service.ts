import { ICE_SERVERS } from "../config/constant";

export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

const DEFAULT_ICE_SERVERS: IceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export class ConfigService {
  getIceServers(): IceServer[] {
    if (!ICE_SERVERS) return DEFAULT_ICE_SERVERS;
    try {
      const parsed = JSON.parse(ICE_SERVERS);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      return DEFAULT_ICE_SERVERS;
    } catch {
      return DEFAULT_ICE_SERVERS;
    }
  }
}
