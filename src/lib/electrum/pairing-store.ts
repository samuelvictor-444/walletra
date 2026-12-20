
import { Redis } from "@upstash/redis";
import { createHash, randomBytes, randomUUID } from "node:crypto";

const SESSION_TTL = 300; // 5 minutes

type PairingStatus = "waiting" | "approved" | "rejected";

export interface PairingSession {
  id: string;
  browserTokenHash: string;
  pairingTokenHash: string;
  status: PairingStatus;
  createdAt: number;
  expiresAt: number;
  walletInfo?: {
    walletType: "bitcoin";
    network: string;
    address: string;
    balanceSats: number;
  };
}

function getRedis() {
  const url = process.env["UPSTASH_REDIS_REST_URL"];
  const token = process.env["UPSTASH_REDIS_REST_TOKEN"];

  if (!url || !token) {
    throw new Error("Upstash Redis environment variables are missing.");
  }

  return new Redis({ url, token });
}

function generateToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionKey(id: string) {
  return `walletra:electrum:pairing:${id}`;
}

export async function createPairingSession() {
  const redis = getRedis();

  const id = randomUUID();
  const browserToken = generateToken();
  const pairingToken = generateToken();
  const now = Date.now();

  const session: PairingSession = {
    id,
    browserTokenHash: hashToken(browserToken),
    pairingTokenHash: hashToken(pairingToken),
    status: "waiting",
    createdAt: now,
    expiresAt: now + SESSION_TTL * 1000,
  };

  await redis.set(sessionKey(id), session, {
    ex: SESSION_TTL,
    nx: true,
  });

  return {
    id,
    browserToken,
    pairingToken,
    expiresIn: SESSION_TTL,
  };
}

export async function getPairingSession(id: string) {
  return getRedis().get<PairingSession>(sessionKey(id));
}

export async function savePairingSession(session: PairingSession) {
  const remaining = Math.ceil(
    (session.expiresAt - Date.now()) / 1000,
  );

  if (remaining <= 0) {
    await getRedis().del(sessionKey(session.id));
    return false;
  }

  await getRedis().set(sessionKey(session.id), session, {
    ex: remaining,
  });

  return true;
}
