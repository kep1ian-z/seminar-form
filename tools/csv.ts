// CSV 읽기·쓰기와 결과 행 변환

// 따옴표와 셀 안 줄바꿈을 지원하는 CSV 파서
export function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    const source = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < source.length; i += 1) {
        const char = source[i];
        if (quoted) {
            if (char === '"' && source[i + 1] === '"') {
                cell += '"';
                i += 1;
            } else if (char === '"') {
                quoted = false;
            } else {
                cell += char;
            }
        } else if (char === '"') {
            quoted = true;
        } else if (char === ',') {
            row.push(cell);
            cell = '';
        } else if (char === '\n') {
            row.push(cell.replace(/\r$/, ''));
            rows.push(row);
            row = [];
            cell = '';
        } else {
            cell += char;
        }
    }
    if (cell !== '' || row.length > 0) {
        row.push(cell);
        rows.push(row);
    }
    return rows;
}

// CSV 문자열로 변환
export function toCsv(rows: (string | number | null)[][]): string {
    const quote = (value: string | number | null) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    return rows.map((row) => row.map(quote).join(',')).join('\r\n');
}

const targetNames = ['ad', 'card1', 'card2', 'card3', 'card4', 'card5', 'card6', 'graph', 'evidence', 'both'];

export const resultHeader = [
    'id', 'condition', 'surveyVersion', 'stimulusVersion', 'startedAtUtc',
    'q1', 'q2', 'q3', 'interest', 'age',
    ...targetNames.map((name) => `${name}Seconds`),
    'maxCard', 'cardPath', 'failedImages', 'events', 'rawJson',
];

// 복호화한 결과 하나를 표의 한 행으로 변환
export function toRow(json: string): (string | number | null)[] {
    const data = JSON.parse(json);
    // 저장 단위 0.1초. 기록이 없는 대상은 빈칸 (로딩 실패와 미표시는 failedImages로 구분)
    const seconds = targetNames.map((name) => (data.t[name] ? data.t[name][2] / 10 : null));
    const shown = targetNames.slice(1, 7).flatMap((name, index) => (data.t[name]?.[3] > 0 ? [index + 1] : []));
    return [
        data.id, data.c, data.sv, data.mv, data.at,
        ...data.a,
        ...seconds,
        shown.length > 0 ? Math.max(...shown) : null,
        data.path.join('>'), data.fail.join(' '), JSON.stringify(data.ev), json,
    ];
}
