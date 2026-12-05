import type { FeedView } from '../feed/feed.ts';
import { addEvent, saveSession, type Session } from '../session/state.ts';
import { Tracker } from './tracker.ts';

// 피드 DOM을 추적기에 연결한다. 반환 함수를 호출하면 추적을 끝낸다
export function observeFeed(view: FeedView, session: Session): () => void {
    const tracker = new Tracker(session.tracking);
    const offset = Date.now() - session.startedAt - performance.now();
    const now = () => Math.round(offset + performance.now());
    const controller = new AbortController();
    const { signal } = controller;
    let width = window.innerWidth;

    tracker.setActive(document.visibilityState === 'visible', now());
    // 'feed'는 피드 화면 전체의 활성 체류 시간 (비활성 탭 제외)
    tracker.setRatio('feed', 1, now());
    addEvent(session, 'size', `${window.innerWidth}x${window.innerHeight}`);

    // 가로 스크롤에 가려진 부분은 교차 비율에서 제외된다
    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                const key = view.targets.get(entry.target);
                if (key) {
                    tracker.setRatio(key, entry.isIntersecting ? entry.intersectionRatio : 0, now());
                }
            }
        },
        { threshold: Array.from({ length: 21 }, (_, index) => index / 20) },
    );
    for (const target of view.targets.keys()) {
        observer.observe(target);
    }

    // 지금까지의 기록 저장
    const save = () => {
        tracker.flush(now());
        saveSession(session);
    };

    view.track.addEventListener(
        'scroll',
        () => {
            const card = Math.round(view.track.scrollLeft / view.track.clientWidth) + 1;
            if (card !== session.currentCard) {
                session.currentCard = card;
                if (session.cardPath.length < 60) {
                    session.cardPath.push(card);
                }
                save();
            }
        },
        { passive: true, signal },
    );
    document.addEventListener(
        'visibilitychange',
        () => {
            const visible = document.visibilityState === 'visible';
            tracker.setActive(visible, now());
            addEvent(session, visible ? 'shown' : 'hidden');
            save();
        },
        { signal },
    );
    window.addEventListener('pagehide', save, { signal });
    window.addEventListener(
        'resize',
        () => {
            // 주소창에 의한 높이 변화는 제외
            if (window.innerWidth !== width) {
                width = window.innerWidth;
                addEvent(session, 'size', `${window.innerWidth}x${window.innerHeight}`);
            }
        },
        { signal },
    );
    const timer = window.setInterval(save, 2000);

    return () => {
        observer.disconnect();
        controller.abort();
        window.clearInterval(timer);
        tracker.stop(now());
        saveSession(session);
    };
}
