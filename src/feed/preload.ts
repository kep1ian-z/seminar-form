import { imageUrl, type Card } from '../config/stimuli.ts';
import { logger } from '../lib/logger.ts';

// 이미지 한 장을 불러온다. 8초 안에 못 받으면 실패로 본다
function loadImage(url: string): Promise<boolean> {
    return new Promise((resolve) => {
        const image = new Image();
        const timer = window.setTimeout(() => resolve(false), 8000);
        image.onload = () => {
            window.clearTimeout(timer);
            resolve(true);
        };
        image.onerror = () => {
            window.clearTimeout(timer);
            resolve(false);
        };
        image.src = url;
    });
}

// 일반 게시물 사진을 미리 불러온다. 실패해도 진행하고 로그만 남긴다
export async function preloadImages(urls: string[]): Promise<void> {
    const results = await Promise.all(urls.map(loadImage));
    const failed = urls.filter((_, index) => !results[index]);
    if (failed.length > 0) {
        logger.warn('일반 게시물 이미지 로딩 실패', failed);
    }
}

// 탐색 전에 카드를 모두 준비하고 실패한 카드 번호(1부터)를 돌려준다
export async function preloadCards(cards: Card[]): Promise<number[]> {
    const results = await Promise.all(cards.map((card) => loadImage(imageUrl(card.file))));
    const failed = results.flatMap((ok, index) => (ok ? [] : [index + 1]));
    if (failed.length > 0) {
        logger.warn('이미지 로딩 실패', failed);
    }
    return failed;
}
