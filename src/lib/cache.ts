import Redis from "ioredis";
import superjson from "superjson";

const EQUIPMENT_VERSION_KEY = "equipment:version";
const DEFAULT_TTL_SECONDS = 60;

const globalForRedis = globalThis as unknown as {
  redis: Redis | null | undefined;
};

const createRedisClient = (): Redis | null => {
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    return null;
  }

  const client = new Redis(url, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    enableOfflineQueue: false,
  });

  client.on("error", () => {
    // Graceful fallback: cache errors are suppressed so DB reads continue uninterrupted.
  });

  return client;
};

const getRedisClient = (): Redis | null => {
  if (globalForRedis.redis === undefined) {
    globalForRedis.redis = createRedisClient();
  }
  return globalForRedis.redis;
};

export const cached = async <T>(
  key: string,
  load: () => Promise<T>,
  ttl = DEFAULT_TTL_SECONDS,
): Promise<T> => {
  const redis = getRedisClient();
  if (!redis) {
    return load();
  }

  try {
    if (redis.status === "wait") {
      await redis.connect().catch(() => undefined);
    }

    const version = await redis.get(EQUIPMENT_VERSION_KEY).catch(() => null);
    const fullKey = `equipment:v${version ?? "0"}:${key}`;

    const hit = await redis.get(fullKey).catch(() => null);
    if (hit) {
      return superjson.parse<T>(hit);
    }

    const data = await load();
    await redis
      .set(fullKey, superjson.stringify(data), "EX", ttl)
      .catch(() => undefined);
    return data;
  } catch {
    return load();
  }
};

export const bumpCache = async (): Promise<void> => {
  const redis = getRedisClient();
  if (!redis) {
    return;
  }

  try {
    if (redis.status === "wait") {
      await redis.connect().catch(() => undefined);
    }
    await redis.incr(EQUIPMENT_VERSION_KEY).catch(() => undefined);
  } catch {
    // Ignore Redis failure; cached entries will expire naturally within TTL.
  }
};

