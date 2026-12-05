import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sodium from 'libsodium-wrappers';
import { describe, expect, it } from 'vitest';
import { stimuli } from '../../src/config/stimuli.ts';
import { encryptResult } from '../../src/result/encrypt.ts';
import { fromLines } from '../../src/result/format.ts';
import { Tracker } from '../../src/tracking/tracker.ts';

// 자극물 파일 해시
const hash = (file: string) => createHash('md5').update(readFileSync(`public/stimuli/${file}`)).digest('hex');

describe('표시 시간 누적', () => {
    it('50% 이상이고 탭이 활성일 때만 누적한다', () => {
        const tracker = new Tracker();
        tracker.setRatio('card1', 0.4, 0);
        tracker.setRatio('card1', 0.5, 100);
        tracker.setActive(false, 300);
        tracker.setActive(true, 1000);
        tracker.setRatio('card1', 0.2, 1100);
        tracker.stop(5000);
        expect(tracker.data.targets.card1.totalMs).toBe(300);
        expect(tracker.data.targets.card1.firstAt).toBe(100);
    });

    it('그래프와 근거 블록의 동시 표시를 따로 누적한다', () => {
        const tracker = new Tracker();
        tracker.setRatio('graph', 1, 0);
        tracker.setRatio('evidence', 1, 200);
        tracker.setRatio('graph', 0, 500);
        expect(tracker.data.targets.both.totalMs).toBe(300);
    });
});

describe('결과 문자열', () => {
    it('암호화 후 OCR 혼동 문자를 보정해 복호화한다', async () => {
        await sodium.ready;
        const pair = sodium.crypto_box_keypair();
        const publicKey = sodium.to_base64(pair.publicKey, sodium.base64_variants.ORIGINAL);
        const payload = { id: 'TEST', a: [1, null, 4] };
        const lines = await encryptResult(payload, publicKey);
        // 본문의 0을 O로 잘못 읽은 상황
        const misread = lines.map((line) => line.replace(/ (.*) /, (part) => part.replace(/0/g, 'O')));
        const plain = sodium.crypto_box_seal_open(fromLines(misread), pair.publicKey, pair.privateKey, 'text');
        expect(JSON.parse(plain)).toEqual(payload);
    });

    it('글자가 틀리거나 줄이 빠지면 거부한다', async () => {
        await sodium.ready;
        const publicKey = sodium.to_base64(sodium.crypto_box_keypair().publicKey, sodium.base64_variants.ORIGINAL);
        const lines = await encryptResult({ text: 'x'.repeat(100) }, publicKey);
        const broken = [...lines];
        broken[0] = broken[0].slice(0, 3) + (broken[0][3] === 'A' ? 'B' : 'A') + broken[0].slice(4);
        expect(() => fromLines(broken)).toThrow('01');
        expect(() => fromLines(lines.slice(1))).toThrow('누락');
    });
});

describe('자극물 구성', () => {
    it('카드 수가 같고 5장 이상이다', () => {
        expect(stimuli.A.length).toBe(stimuli.B.length);
        expect(stimuli.A.length).toBeGreaterThanOrEqual(5);
    });

    it('2번과 6번 외의 카드는 동일하다', () => {
        stimuli.A.forEach((card, index) => {
            const same = hash(card.file) === hash(stimuli.B[index].file);
            expect(same).toBe(index !== 1 && index !== 5);
        });
    });

    it('근거 블록은 A는 그래프 카드, B는 마지막 카드에 있다', () => {
        const cardsWith = (condition: 'A' | 'B', name: string) =>
            stimuli[condition].flatMap((card, index) => (card.regions.some((r) => r.name === name) ? [index] : []));
        expect(cardsWith('A', 'evidence')).toEqual(cardsWith('A', 'graph'));
        expect(cardsWith('B', 'evidence')).toEqual([stimuli.B.length - 1]);
        expect(cardsWith('B', 'evidence')[0] - cardsWith('B', 'graph')[0]).toBeGreaterThan(1);
    });
});
