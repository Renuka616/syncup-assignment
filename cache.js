const { createClient } = require("redis");

let redisClient = null;
let isConnected = false;

const CACHE_TTL = 60; // cache expires after 60 seconds

/**
 * Connect to Redis. If Redis is unavailable, app still works (graceful degradation).
 */
const connectRedis = async () => {
  try {
    redisClient = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
    });

    redisClient.on("error", (err) => {
      console.warn("⚠️  Redis error (cache disabled):", err.message);
      isConnected = false;
    });

    redisClient.on("connect", () => {
      console.log("✅ Redis connected");
      isConnected = true;
    });

    redisClient.on("reconnecting", () => {
      console.log("🔄 Redis reconnecting...");
    });

    await redisClient.connect();
  } catch (err) {
    console.warn("⚠️  Could not connect to Redis. Running without cache.");
    isConnected = false;
  }
};

/**
 * Get a cached value by key.
 * Returns parsed JSON or null if not found / Redis unavailable.
 */
const getCache = async (key) => {
  if (!isConnected || !redisClient) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.warn("⚠️  Redis GET error:", err.message);
    return null;
  }
};

/**
 * Set a cached value with TTL (default 60 seconds).
 */
const setCache = async (key, value, ttl = CACHE_TTL) => {
  if (!isConnected || !redisClient) return;
  try {
    await redisClient.setEx(key, ttl, JSON.stringify(value));
  } catch (err) {
    console.warn("⚠️  Redis SET error:", err.message);
  }
};

/**
 * Delete a cached key (used when data changes).
 */
const deleteCache = async (key) => {
  if (!isConnected || !redisClient) return;
  try {
    await redisClient.del(key);
  } catch (err) {
    console.warn("⚠️  Redis DEL error:", err.message);
  }
};

const isCacheConnected = () => isConnected;

module.exports = { connectRedis, getCache, setCache, deleteCache, isCacheConnected };
