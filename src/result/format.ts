// OCR용 결과 문자열 인코딩. 브라우저와 복호화 도구가 함께 쓴다

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const charsPerLine = 24;
const groupSize = 6;

// 바이트를 Crockford Base32로 변환
export function encodeBase32(bytes: Uint8Array): string {
    let bits = 0;
    let value = 0;
    let output = '';
    for (const byte of bytes) {
        value = ((value << 8) | byte) & 0xffff;
        bits += 8;
        while (bits >= 5) {
            output += alphabet[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += alphabet[(value << (5 - bits)) & 31];
    }
    return output;
}

// Base32 문자열을 바이트로 변환
export function decodeBase32(text: string): Uint8Array {
    let bits = 0;
    let value = 0;
    const output: number[] = [];
    for (const char of text) {
        const index = alphabet.indexOf(char);
        if (index < 0) {
            throw new Error(`허용되지 않는 문자: ${char}`);
        }
        value = ((value << 5) | index) & 0xffff;
        bits += 5;
        if (bits >= 8) {
            output.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return new Uint8Array(output);
}

// OCR에서 자주 헷갈리는 문자 보정
export function normalizeOcr(text: string): string {
    return text.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
}

// CRC-32 검증값(8자리 16진수)
export function checksum(text: string): string {
    let crc = 0xffffffff;
    for (let i = 0; i < text.length; i += 1) {
        crc ^= text.charCodeAt(i);
        for (let bit = 0; bit < 8; bit += 1) {
            crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
        }
    }
    return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0').toUpperCase();
}

// 줄 검증값은 줄 번호를 포함한 4자리
const lineCheck = (number: string, body: string): string => checksum(number + body).slice(0, 4);

// 암호문을 순번·검증값이 있는 줄 목록으로 변환. 마지막 줄은 전체 검증값
export function toLines(bytes: Uint8Array): string[] {
    const encoded = encodeBase32(bytes);
    const lines: string[] = [];
    for (let start = 0; start < encoded.length; start += charsPerLine) {
        const body = encoded.slice(start, start + charsPerLine);
        const number = String(lines.length + 1).padStart(2, '0');
        const groups = body.match(new RegExp(`.{1,${groupSize}}`, 'g'))!.join(' ');
        lines.push(`${number} ${groups} ${lineCheck(number, body)}`);
    }
    lines.push(`END ${String(lines.length).padStart(2, '0')} ${checksum(encoded)}`);
    return lines;
}

// 줄 목록을 검증하고 암호문 바이트로 복원
export function fromLines(lines: string[]): Uint8Array {
    const bodies = new Map<number, string>();
    const badLines: string[] = [];
    let end: { count: number; check: string } | null = null;
    for (const raw of lines) {
        const parts = raw.trim().split(/\s+/);
        if (parts[0]?.toUpperCase() === 'END') {
            end = { count: Number(normalizeOcr(parts[1] ?? '')), check: normalizeOcr(parts[2] ?? '') };
            continue;
        }
        if (parts.length < 3 || !/^\d+$/.test(parts[0])) {
            continue;
        }
        const number = normalizeOcr(parts[0]).padStart(2, '0');
        const check = normalizeOcr(parts[parts.length - 1]);
        const body = normalizeOcr(parts.slice(1, -1).join(''));
        if (lineCheck(number, body) !== check) {
            badLines.push(number);
        } else {
            bodies.set(Number(number), body);
        }
    }
    if (badLines.length > 0) {
        throw new Error(`검증 실패한 줄: ${badLines.join(', ')}`);
    }
    if (!end) {
        throw new Error('END 줄이 없음');
    }
    let encoded = '';
    for (let number = 1; number <= end.count; number += 1) {
        const body = bodies.get(number);
        if (body === undefined) {
            throw new Error(`누락된 줄: ${number}`);
        }
        encoded += body;
    }
    if (checksum(encoded) !== end.check) {
        throw new Error('전체 검증값 불일치');
    }
    return decodeBase32(encoded);
}
