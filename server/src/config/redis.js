// ==============================================================================
// Redis Configuration (server/src/config/redis.js)
// ==============================================================================
// Provides an optional Redis client and a factory for rate-limit-redis stores.
// When REDIS_URL is configured, rate-limit counters are shared across server
// instances in Redis. When REDIS_URL is omitted, express-rate-limit falls back
// gracefully to its built-in in-memory store for local development.

const { createClient } = require("redis");
const { RedisStore } = require("rate-limit-redis");

let redisClient = null;
let connectPromise = null;

function isRedisConfigured() {
  return Boolean(process.env.REDIS_URL && process.env.REDIS_URL.trim());
}

/**
 * Lazily initialize the Redis client when REDIS_URL is configured.
 */
function getRedisClient() {
  if (!isRedisConfigured()) {
    return null;
  }

  if (!redisClient) {
    redisClient = createClient({
      url: process.env.REDIS_URL.trim(),
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 5) {
            return new Error("Redis reconnect limit reached");
          }
          return Math.min(retries * 200, 2000);
        }
      }
    });

    redisClient.on("error", (err) => {
      console.warn(`Redis client warning: ${err.message}`);
    });
  }

  return redisClient;
}

/**
 * Connect to Redis at server startup if REDIS_URL is set.
 * Never crashes the server if Redis is unavailable.
 */
async function connectRedis() {
  if (!isRedisConfigured()) {
    console.log(" Rate Limiter Store: In-memory (set REDIS_URL to enable Redis store)");
    return null;
  }

  const client = getRedisClient();
  if (client.isOpen) {
    return client;
  }

  if (!connectPromise) {
    connectPromise = client
      .connect()
      .then(() => {
        console.log(" Redis Connected successfully for distributed rate limiting");
        return client;
      })
      .catch((err) => {
        console.warn(` Warning: Could not connect to Redis (${err.message}). Rate limiting will pass through on store error.`);
        connectPromise = null;
        return null;
      });
  }

  return connectPromise;
}

/**
 * Create a dedicated RedisStore instance for a single rate limiter.
 * Returns undefined when REDIS_URL is not configured so express-rate-limit
 * uses its default MemoryStore.
 * @param {string} prefix - Unique Redis key prefix for the limiter
 */
function createRateLimitStore(prefix) {
  const client = getRedisClient();
  if (!client) {
    return undefined;
  }

  return new RedisStore({
    prefix,
    sendCommand: async (...args) => {
      if (!client.isOpen) {
        await connectRedis();
      }
      if (!client.isOpen) {
        throw new Error("Redis connection unavailable");
      }
      return client.sendCommand(args);
    }
  });
}

module.exports = {
  isRedisConfigured,
  connectRedis,
  createRateLimitStore
};
