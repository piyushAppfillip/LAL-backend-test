import Redis from 'ioredis';
import { ENV } from './env.config';

export const createBullMQConnection = () =>
  new Redis({
    host: ENV.REDIS.HOST,
    port: ENV.REDIS.PORT,
    password: ENV.REDIS.PASSWORD,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  }) as any;

const redisClient = new Redis(ENV.REDIS.URL, {
  maxRetriesPerRequest: null,
  retryStrategy: (retries) => {
    if (retries > 10) return null;
    return retries * 100;
  },
});

redisClient.on('error', (err: any) => console.log('Redis Client Error', err));
redisClient.on('connect', () => console.log('🚀 Redis Client Connected'));

export const connectRedis = async () => {
  await redisClient.ping();
};

export default redisClient;
