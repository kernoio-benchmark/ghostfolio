// Angular dev-server proxy for an agent slot: apps/client/proxy.conf.json with
// the slot's API_PORT (from .env.agent.<id>, passed in by PM2) instead of 3333.
const target = `http://0.0.0.0:${process.env.API_PORT ?? 3333}`;

export default {
  '/admin/queues': { target, secure: false },
  '/api': { target, secure: false },
  '/assets': { target, secure: false }
};
