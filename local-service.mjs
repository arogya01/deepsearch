import { env } from 'node:process';

const services = { DATABASE_URL: 5432, REDIS_URL: 6379 };
const key = process.argv[2];
if (!Object.hasOwn(services, key) || !URL.canParse(env[key])) {
  console.error('Set a valid DATABASE_URL or REDIS_URL in .env');
  process.exit(1);
}

const url = new URL(env[key]);
if (!['localhost', '127.0.0.1'].includes(url.hostname) ||
    !/^[A-Za-z0-9_-]+$/.test(url.password) ||
    url.password.startsWith('CHANGE_') || ['password', 'redis-pw'].includes(url.password)) {
  console.error('Use a loopback host and a unique URL-safe password in ' + key);
  process.exit(1);
}
console.log(url.password, url.port || services[key]);
