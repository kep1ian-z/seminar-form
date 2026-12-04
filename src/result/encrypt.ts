import sodium from 'libsodium-wrappers';
import { toLines } from './format.ts';

// 연구팀 공개키로 암호화해 줄 목록을 만든다
export async function encryptResult(payload: unknown, publicKeyBase64: string): Promise<string[]> {
    await sodium.ready;
    const publicKey = sodium.from_base64(publicKeyBase64, sodium.base64_variants.ORIGINAL);
    const sealed = sodium.crypto_box_seal(JSON.stringify(payload), publicKey);
    return toLines(sealed);
}
