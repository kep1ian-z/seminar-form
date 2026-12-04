// 사용법: npm run collect -- <구글 폼 응답 CSV> [개인키 파일]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import sodium from 'libsodium-wrappers';
import { fromLines } from '../src/result/format.ts';
import { parseCsv, resultHeader, toCsv, toRow } from './csv.ts';

const [inputPath, keyPath = join(homedir(), 'seminar-form-keys', 'privateKey.txt')] = process.argv.slice(2);

if (!inputPath) {
    process.stderr.write('사용법: npm run collect -- <응답 CSV> [개인키 파일]\n');
    process.exit(1);
}

await sodium.ready;
const [publicKey, privateKey] = readFileSync(keyPath, 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => sodium.from_base64(line.trim(), sodium.base64_variants.ORIGINAL));

const output: (string | number | null)[][] = [[...resultHeader, 'csvRow', 'duplicate']];
const seen = new Set<string>();
let failed = 0;

// 첫 행은 제목. 결과(END 줄)가 든 셀을 찾아 복호화한다
parseCsv(readFileSync(inputPath, 'utf8'))
    .slice(1)
    .forEach((row, index) => {
        const rowNumber = index + 2;
        try {
            const cell = row.find((value) => /\bEND\b/i.test(value));
            if (!cell) {
                throw new Error('결과 문자열이 없음');
            }
            const sealed = fromLines(cell.split(/\r?\n/));
            const values = toRow(sodium.crypto_box_seal_open(sealed, publicKey, privateKey, 'text'));
            const id = String(values[0]);
            output.push([...values, rowNumber, seen.has(id) ? 'Y' : '']);
            seen.add(id);
        } catch (error) {
            failed += 1;
            process.stderr.write(`${rowNumber}행 실패: ${(error as Error).message}\n`);
        }
    });

const resultDir = resolve(import.meta.dirname, '../results');
mkdirSync(resultDir, { recursive: true });
// 엑셀에서 한글이 깨지지 않도록 BOM을 붙인다
writeFileSync(join(resultDir, 'results.csv'), `\uFEFF${toCsv(output)}`);
process.stdout.write(`성공 ${output.length - 1}건, 실패 ${failed}건 → results/results.csv\n`);
