const { createClient } = require('redis');
const { createAdapter } = require('@socket.io/redis-adapter');

const setupRedis = async (io) => {
  const pubClient = createClient({ url: process.env.REDIS_URL });
  const subClient = pubClient.duplicate();

  try {
    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    console.log('Redis connected and Socket.io adapter set up');
  } catch (err) {
    console.error('Redis connection error:', err);
  }
};

module.exports = setupRedis;
