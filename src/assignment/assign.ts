import type { Condition } from '../config/stimuli.ts';

// 1:1 단순 무작위 배정
export function assignCondition(): Condition {
    const bytes = crypto.getRandomValues(new Uint8Array(1));
    return bytes[0] % 2 === 0 ? 'A' : 'B';
}

// 참가자별 결과 식별자 (직접 식별정보 아님)
export function createParticipantId(): string {
    const alphabet = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
    const limit = 256 - (256 % alphabet.length);
    let id = '';
    while (id.length < 8) {
        const [byte] = crypto.getRandomValues(new Uint8Array(1));
        if (byte < limit) {
            id += alphabet[byte % alphabet.length];
        }
    }
    return id;
}
