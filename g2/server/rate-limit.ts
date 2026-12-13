const WINDOW_MS = 60_000;
const MAX_CREATES_PER_WINDOW = 12;

type Bucket = { count: number; resetAt: number };

const createBuckets = new Map<string, Bucket>();

export function assertRoomCreateAllowed(socketId: string) {
  const now = Date.now();
  let bucket = createBuckets.get(socketId);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    createBuckets.set(socketId, bucket);
  }
  bucket.count += 1;
  if (bucket.count > MAX_CREATES_PER_WINDOW) {
    throw new Error("RATE_LIMIT");
  }
}

export function clearRateLimit(socketId: string) {
  createBuckets.delete(socketId);
}