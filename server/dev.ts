import { spawn } from 'node:child_process';
import path from 'node:path';

const api = spawn(process.execPath, [path.resolve('node_modules/tsx/dist/cli.mjs'), 'server/index.ts'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.API_PORT || '3001', API_ONLY: 'true' },
});
const client = spawn(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), '--host', '0.0.0.0'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${process.env.API_PORT || '3001'}` },
});
let stopping = false;
const stop = () => {
  if (stopping) return;
  stopping = true;
  api.kill('SIGTERM');
  client.kill('SIGTERM');
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
api.on('exit', code => {
  if (!stopping && code && code !== 0) {
    client.kill('SIGTERM');
    process.exitCode = code;
  }
});
client.on('exit', code => {
  if (!stopping && code && code !== 0) {
    api.kill('SIGTERM');
    process.exitCode = code;
  }
});
