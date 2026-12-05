import { imageSize, imageUrl, stimuli } from '../config/stimuli.ts';
import { accountName, showFillerPosts } from '../config/study.ts';
import { el } from '../lib/dom.ts';
import type { Session } from '../session/state.ts';

// 일반 게시물 (두 조건 동일). 사진은 public/feed/post{게시물}_{순번}.jpg
const fillerPosts = [
    { account: 'stage_log', photoCount: 4, text: '젠장 나는 연극이 좋다' },
    { account: 'trip_memo', photoCount: 5, text: '중국여행! (2026.08.09 ~ 2026.08.15)' },
    { account: 'food_note', photoCount: 3, text: '역시 사람이 맛있는 걸 먹어야 돼' },
    { account: 'daily_wish', photoCount: 1, text: '올해 모든 일 다 잘되게 해주세요^^' },
];

// 일반 게시물 하나의 사진 경로 목록
const fillerPhotos = (index: number): string[] =>
    Array.from({ length: fillerPosts[index].photoCount }, (_, photo) => `./feed/post${index + 1}_${photo + 1}.jpg`);

// 미리 불러올 일반 게시물 사진 전체
export const fillerPhotoUrls = showFillerPosts ? fillerPosts.flatMap((_, index) => fillerPhotos(index)) : [];

export interface FeedView {
    root: HTMLElement;
    ad: HTMLElement;
    track: HTMLElement;
    // 추적 대상 요소
    targets: Map<Element, string>;
    startButton: HTMLButtonElement;
}

// 게시물 머리글
function postHeader(account: string, label = ''): HTMLElement {
    const header = el('header', 'postHeader');
    header.append(el('span', 'avatar'), el('strong', '', account));
    if (label) {
        header.append(el('span', 'adLabel', label));
    }
    return header;
}

// 좌우로 넘기는 이미지 묶음. 두 장 이상이면 현재 위치를 표시한다
function buildCarousel(slides: HTMLElement[]) {
    const viewport = el('div', 'carousel');
    const track = el('div', 'track');
    const dots = el('div', 'dots');
    const counter = el('span', 'counter');
    track.append(...slides);
    viewport.append(track);
    if (slides.length > 1) {
        dots.append(...slides.map(() => el('span', 'dot')));
        viewport.append(counter);
        // 현재 위치 표시 갱신
        const showPosition = (current: number) => {
            counter.textContent = `${current}/${slides.length}`;
            [...dots.children].forEach((dot, index) => dot.classList.toggle('on', index === current - 1));
        };
        showPosition(1);
        track.addEventListener('scroll', () => showPosition(Math.round(track.scrollLeft / track.clientWidth) + 1), {
            passive: true,
        });
    }
    return { viewport, track, dots };
}

// 이미지 한 장
function photo(src: string, alt: string): HTMLImageElement {
    const image = el('img');
    image.src = src;
    image.alt = alt;
    image.draggable = false;
    return image;
}

// 일반 게시물 하나. 이미지 영역을 추적 대상(post1~4)으로 등록한다
function fillerPost(index: number, targets: Map<Element, string>): HTMLElement {
    const post = fillerPosts[index];
    const article = el('article', 'post');
    const slides = fillerPhotos(index).map((src, number) => {
        const slide = el('div', 'slide');
        slide.append(photo(src, `일반 게시물 ${index + 1} 사진 ${number + 1}`));
        return slide;
    });
    const { viewport, dots } = buildCarousel(slides);
    targets.set(viewport, `post${index + 1}`);
    article.append(postHeader(post.account), viewport, dots, el('p', 'caption', post.text));
    return article;
}

// 피드 전체를 만든다
export function buildFeed(session: Session): FeedView {
    const root = el('div', 'feed');
    const targets = new Map<Element, string>();
    const ad = el('article', 'post');

    const slides = stimuli[session.condition].map((card, index) => {
        const number = index + 1;
        const slide = el('div', 'slide');
        if (session.failedImages.includes(number)) {
            slide.append(el('p', 'imageError', '이미지를 불러오지 못했습니다.'));
            return slide;
        }
        slide.append(photo(imageUrl(card.file), `광고 이미지 ${number}`));
        targets.set(slide, `card${number}`);
        for (const region of card.regions) {
            const box = el('div', 'region');
            box.style.left = `${(region.x / imageSize) * 100}%`;
            box.style.top = `${(region.y / imageSize) * 100}%`;
            box.style.width = `${(region.width / imageSize) * 100}%`;
            box.style.height = `${(region.height / imageSize) * 100}%`;
            slide.append(box);
            targets.set(box, region.name);
        }
        return slide;
    });

    const { viewport, track, dots } = buildCarousel(slides);
    ad.append(postHeader(accountName, '광고'), viewport, dots);
    targets.set(viewport, 'ad');

    const end = el('div', 'feedEnd');
    const startButton = el('button', 'primary', '설문 시작');
    end.append(el('p', '', '피드를 모두 보았습니다.'), startButton);

    if (showFillerPosts) {
        const [post1, post2, post3, post4] = fillerPosts.map((_, index) => fillerPost(index, targets));
        root.append(post1, post2, ad, post3, post4, end);
    } else {
        root.append(ad, end);
    }
    return { root, ad, track, targets, startButton };
}
