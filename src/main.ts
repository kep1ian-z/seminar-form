import './style.css';
import { publicKey } from './config/publicKey.ts';
import { questions, type QuestionKey } from './config/questions.ts';
import { stimuli } from './config/stimuli.ts';
import { buildFeed, fillerPhotoUrls } from './feed/feed.ts';
import { preloadCards, preloadImages } from './feed/preload.ts';
import { el } from './lib/dom.ts';
import { logger } from './lib/logger.ts';
import { encryptResult } from './result/encrypt.ts';
import { buildPayload } from './result/payload.ts';
import { consentScreen, declinedScreen, doneScreen, guideScreen, questionScreen } from './screens/screens.ts';
import { addEvent, advance, loadSession, saveSession } from './session/state.ts';
import { observeFeed } from './tracking/observe.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const session = loadSession();

// 화면 교체
function show(node: HTMLElement): void {
    app.replaceChildren(node);
    window.scrollTo(0, 0);
}

// 다음 단계로 이동해 그린다
function next(): void {
    advance(session);
    void render();
}

// 피드 화면과 추적 시작
function showFeed(): void {
    const view = buildFeed(session);
    show(view.root);
    // 새로 열리면 첫 카드부터 보이므로 이동 순서에도 남긴다
    if (session.cardPath.at(-1) !== 1) {
        session.cardPath.push(1);
    }
    session.currentCard = 1;
    const stopTracking = observeFeed(view, session);
    view.startButton.onclick = () => {
        stopTracking();
        addEvent(session, 'surveyStart');
        // 뒤로가기를 눌러도 설문에 머물도록 기록을 하나 쌓는다
        history.pushState(null, '');
        next();
    };
}

// 암호화 결과를 만들어 완료 화면을 보여준다
async function showResult(): Promise<void> {
    try {
        if (!session.result) {
            addEvent(session, 'submit');
            const lines = await encryptResult(buildPayload(session), publicKey);
            session.result = lines.join('\n');
            saveSession(session);
        }
        show(doneScreen(session.id, `${session.surveyVersion}-${session.stimulusVersion}`, session.result.split('\n')));
    } catch (error) {
        logger.error('결과 생성 실패', error);
        const screen = el('section', 'screen');
        const retry = el('button', 'primary', '다시 시도');
        retry.onclick = () => void showResult();
        screen.append(el('p', '', '결과를 만들지 못했습니다.'), retry);
        show(screen);
    }
}

// 현재 단계 화면을 그린다
async function render(): Promise<void> {
    const { stage } = session;
    if (stage === 'consent') {
        show(consentScreen(next, () => show(declinedScreen())));
    } else if (stage === 'guide') {
        show(
            guideScreen(async () => {
                const [failedCards] = await Promise.all([
                    preloadCards(stimuli[session.condition]),
                    preloadImages(fillerPhotoUrls),
                ]);
                session.failedImages = failedCards;
                next();
            }),
        );
    } else if (stage === 'feed') {
        showFeed();
    } else if (stage === 'done') {
        await showResult();
    } else {
        const key: QuestionKey = stage;
        show(
            questionScreen(questions[key], (value) => {
                session.answers[key] = value;
                next();
            }),
        );
    }
}

window.addEventListener('popstate', () => {
    if (session.stage !== 'consent' && session.stage !== 'guide' && session.stage !== 'feed') {
        addEvent(session, 'back', session.stage);
        saveSession(session);
        history.pushState(null, '');
    }
});

// 개발 서버에서만 ?reset 으로 처음부터 다시 시작
if (import.meta.env.DEV && location.search.includes('reset')) {
    localStorage.clear();
    location.replace(location.pathname);
} else {
    // 피드 도중 다시 열린 경우 당시 카드 상태를 남긴다
    if (session.stage === 'feed') {
        addEvent(session, 'reopen', `card${session.currentCard}`);
        saveSession(session);
    }
    void render();
}
