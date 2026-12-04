// 키 쌍 생성: 개인키는 저장소 밖에, 공개키만 소스에 저장한다
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import sodium from 'libsodium-wrappers';

const keyDir = join(homedir(), 'seminar-form-keys');
const privatePath = join(keyDir, 'privateKey.txt');

if (existsSync(privatePath)) {
    process.stderr.write(`이미 개인키가 있어 중단: ${privatePath}\n`);
    process.exit(1);
}

await sodium.ready;
const pair = sodium.crypto_box_keypair();
const toText = (bytes: Uint8Array) => sodium.to_base64(bytes, sodium.base64_variants.ORIGINAL);

mkdirSync(keyDir, { recursive: true });
writeFileSync(privatePath, `${toText(pair.publicKey)}\n${toText(pair.privateKey)}\n`, { flag: 'wx' });
writeFileSync(
    resolve(import.meta.dirname, '../src/config/publicKey.ts'),
    `// npm run keys 로 생성. 공개키만 둔다\nexport const publicKey = '${toText(pair.publicKey)}';\n`,
);
process.stdout.write(`개인키 저장: ${privatePath}\n`);
