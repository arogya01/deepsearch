#!/usr/bin/env bash
set -euo pipefail

node --env-file=.env -e '
  const Redis = require("ioredis");
  const url = new URL(process.env.REDIS_URL);
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
    console.error("Expected a local REDIS_URL.");
    process.exit(1);
  }
  const client = new Redis(url.href, { retryStrategy: () => null, connectTimeout: 3000 });
  client.on("error", () => {});
  client.ping()
    .then(reply => console.log(reply))
    .catch(() => {
      console.error("Redis ping failed. Check the local container and REDIS_URL.");
      process.exitCode = 1;
    })
    .finally(() => client.disconnect());
'
