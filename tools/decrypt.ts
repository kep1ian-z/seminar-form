// 사용법: npm run decrypt -- <OCR 결과 텍스트 파일> [개인키 파일]
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sodium from 'libsodium-wrappers';
import { fromLines } from '../src/result/format.ts';

const [inputPath, keyPath = join(homedir(), 'seminar-form-keys', 'privateKey.txt')] = process.argv.slice(2);

if (!inputPath) {
    process.stderr.write('사용법: npm run decrypt -- <텍스트 파일> [개인키 파일]\n');
    process.exit(1);
}

await sodium.ready;
const [publicKey, privateKey] = readFileSync(keyPath, 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => sodium.from_base64(line.trim(), sodium.base64_variants.ORIGINAL));

try {
    const sealed = fromLines(readFileSync(inputPath, 'utf8').split(/\r?\n/));
    const plain = sodium.crypto_box_seal_open(sealed, publicKey, privateKey, 'text');
    process.stdout.write(`${plain}\n`);
} catch (error) {
    process.stderr.write(`복호화 실패: ${(error as Error).message}\n해당 캡처를 다시 확인하세요.\n`);
    process.exit(1);
}
