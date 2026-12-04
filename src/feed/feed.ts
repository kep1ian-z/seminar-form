import { imageSize, imageUrl, stimuli } from '../config/stimuli.ts';
import { accountName } from '../config/study.ts';
import { el } from '../lib/dom.ts';
import type { Session } from '../session/state.ts';

// 일반 게시물 (임시 콘텐츠, 두 조건 동일)
const fillerPosts = [
    { account: 'daily_walk', emoji: '🌳', color: '#dcecd5', text: '퇴근길 산책. 바람이 선선해서 좋았다.' },
    { account: 'cafe_note', emoji: '☕', color: '#efe3d3', text: '오늘의 카페. 창가 자리 성공!' },
    { account: 'room_log', emoji: '🪴', color: '#d9e6ee', text: '책상 정리하고 화분 하나 들였어요.' },
    { account: 'trip_memo', emoji: '🌅', color: '#f4dccd', text: '지난 주말 바다. 또 가고 싶다.' },
];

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

// 일반 게시물 하나
function fillerPost(index: number): HTMLElement {
    const post = fillerPosts[index];
    const article = el('article', 'post');
    const picture = el('div', 'fillerImage', post.emoji);
    picture.style.background = post.color;
    article.append(postHeader(post.account), picture, el('p', 'caption', post.text));
    return article;
}

// 피드 전체를 만든다
export function buildFeed(session: Session): FeedView {
    const root = el('div', 'feed');
    const targets = new Map<Element, string>();
    const ad = el('article', 'post');
    const viewport = el('div', 'carousel');
    const track = el('div', 'track');
    const dots = el('div', 'dots');
    const counter = el('span', 'counter');
    const cards = stimuli[session.condition];

    cards.forEach((card, index) => {
        const number = index + 1;
        const slide = el('div', 'slide');
        if (session.failedImages.includes(number)) {
            slide.append(el('p', 'imageError', '이미지를 불러오지 못했습니다.'));
        } else {
            const image = el('img');
            image.src = imageUrl(card.file);
            image.alt = `광고 이미지 ${number}`;
            image.draggable = false;
            slide.append(image);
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
        }
        track.append(slide);
        dots.append(el('span', index === 0 ? 'dot on' : 'dot'));
    });

    // 현재 위치 표시 갱신
    const showPosition = (current: number) => {
        counter.textContent = `${current}/${cards.length}`;
        [...dots.children].forEach((dot, index) => dot.classList.toggle('on', index === current - 1));
    };
    showPosition(1);
    track.addEventListener('scroll', () => showPosition(Math.round(track.scrollLeft / track.clientWidth) + 1), {
        passive: true,
    });

    viewport.append(track, counter);
    ad.append(postHeader(accountName, '광고'), viewport, dots);
    targets.set(viewport, 'ad');

    const end = el('div', 'feedEnd');
    const startButton = el('button', 'primary', '설문 시작');
    end.append(el('p', '', '피드를 모두 보았습니다.'), startButton);

    root.append(fillerPost(0), fillerPost(1), ad, fillerPost(2), fillerPost(3), end);
    return { root, ad, track, targets, startButton };
}
