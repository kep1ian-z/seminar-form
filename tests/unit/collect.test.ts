import { describe, expect, it } from 'vitest';
import { parseCsv, resultHeader, toCsv, toRow } from '../../tools/csv.ts';

describe('결과 수합', () => {
    it('셀 안의 줄바꿈과 따옴표를 보존한다', () => {
        const rows = [['시간', '결과'], ['1', '01 AB\nEND "x",y']];
        expect(parseCsv(toCsv(rows))).toEqual(rows);
    });

    it('복호화한 결과를 표의 한 행으로 만든다', () => {
        const json = JSON.stringify({
            id: 'X', c: 'B', sv: 's2', mv: 'v3n', at: 't',
            a: [1, null, 4, 2, 3],
            t: { feed: [0, 50, 45, 1, 100], card1: [0, 1, 15, 1, 100], card2: [1, 2, 14, 1, 100], card3: [2, 3, 20, 1, 100], post1: [0, 1, 32, 1, 100] },
            path: [1, 3], fail: [], ev: [['surveyStart', 5, ''], ['submit', 18, '']],
        });
        const row = toRow(json);
        expect(row.length).toBe(resultHeader.length);
        expect(row[resultHeader.indexOf('feedSeconds')]).toBe(4.5);
        expect(row[resultHeader.indexOf('surveySeconds')]).toBe(13);
        expect(row[resultHeader.indexOf('card1Seconds')]).toBe(1.5);
        expect(row[resultHeader.indexOf('graphCardReached')]).toBe(1);
        expect(row[resultHeader.indexOf('graphCardValid15s')]).toBe(0);
        const old = toRow(json.replace('v3n', 'v2n'));
        expect(old[resultHeader.indexOf('graphCardReached')]).toBeNull();
        expect(row[resultHeader.indexOf('post1Seconds')]).toBe(3.2);
        expect(row[resultHeader.indexOf('post2Seconds')]).toBeNull();
        expect(row[resultHeader.indexOf('q2')]).toBeNull();
        expect(row[resultHeader.indexOf('maxCard')]).toBe(3);
    });
});
