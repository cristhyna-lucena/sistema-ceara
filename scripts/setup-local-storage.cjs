const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { parse } = require('dotenv');
const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env');
let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : fs.readFileSync(path.join(root, '.env.example'), 'utf8');
const current = { ...parse(content), ...process.env };
if ((current.S3_PROVIDER && current.S3_PROVIDER !== 'garage') || (current.S3_ENDPOINT && !['http://127.0.0.1:3900', 'http://localhost:3900'].includes(current.S3_ENDPOINT))) {
 throw Error('Storage existente preservado. Revise a configuração antes de inicializar o Garage local.');
}
const values = {
 S3_PROVIDER: 'garage', S3_ENDPOINT: 'http://127.0.0.1:3900', S3_REGION: 'garage', S3_BUCKET: 'ciptea-private',
 S3_ACCESS_KEY: current.S3_ACCESS_KEY || 'GK' + randomBytes(16).toString('hex'),
 S3_SECRET_KEY: current.S3_SECRET_KEY || randomBytes(32).toString('hex'),
 GARAGE_RPC_SECRET: current.GARAGE_RPC_SECRET || randomBytes(32).toString('hex'),
};
for (const [key, value] of Object.entries(values)) {
 const line = `${key}=${value}`; const pattern = new RegExp(`^${key}=.*$`, 'm'); content = pattern.test(content) ? content.replace(pattern, line) : content + '\n' + line;
}
fs.writeFileSync(envPath, content, { mode: 0o600 });
const env = { ...process.env, ...parse(content) };
const prefix = ['compose', '--env-file', '.env', '-f', 'infra/storage.compose.yml'];
function docker(args) {
 const result = spawnSync('docker', [...prefix, ...args], { cwd: root, env, encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
 if (result.status !== 0) throw Error('Falha no Garage local. Verifique o Docker e os logs do serviço, sem publicar credenciais.');
 return result.stdout;
}
async function main() {
 console.log('Preparando armazenamento privado Garage; credenciais ficam apenas no ambiente local.');
 docker(['up', '-d', 'garage']);
 let ready = false;
 for (let i = 0; i < 30; i++) {
  try { docker(['exec', '-T', 'garage', '/garage', 'status']); ready = true; break; } catch { await new Promise(resolve => setTimeout(resolve, 1000)); }
 }
 if (!ready) throw Error('Garage não ficou pronto.');
 const buckets = docker(['exec', '-T', 'garage', '/garage', 'bucket', 'list']);
 for (const bucket of ['ciptea-private', 'ciptea-test-private']) {
  if (!buckets.includes(bucket)) docker(['exec', '-T', 'garage', '/garage', 'bucket', 'create', bucket]);
  docker(['exec', '-T', 'garage', '/garage', 'bucket', 'allow', '--read', '--write', '--owner', '--key', values.S3_ACCESS_KEY, bucket]);
 }
 console.log('Garage local ativo em 127.0.0.1:3900, com buckets privados separados para desenvolvimento e testes.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
