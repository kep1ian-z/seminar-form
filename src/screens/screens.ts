import type { Question } from '../config/questions.ts';
import { productName, submitGuide } from '../config/study.ts';
import { el } from '../lib/dom.ts';

// 제목, 문단, 버튼으로 된 안내 화면
function textScreen(title: string, paragraphs: string[]): HTMLElement {
    const screen = el('section', 'screen');
    screen.append(el('h1', '', title), ...paragraphs.map((text) => el('p', '', text)));
    return screen;
}

// 연구 안내와 동의 (초안. 팀 확인 필요)
export function consentScreen(onAgree: () => void, onDecline: () => void): HTMLElement {
    const screen = textScreen('연구 참여 안내', [
        '온라인 게시물과 제품에 대한 반응을 알아보는 대학 연구입니다. 휴대폰 세로 화면으로 참여해 주세요.',
        '수집 항목: 설문 응답, 화면에 게시물이 표시된 시간과 넘긴 순서, 화면 크기. 이름·전화번호·SNS 계정은 수집하지 않습니다.',
        '결과는 암호화되며, 마지막 화면을 캡처해 제출하면 연구 목적으로만 사용합니다.',
        '참여는 자유이며 언제든 중단할 수 있고, 중단해도 불이익이 없습니다.',
    ]);
    const agree = el('button', 'primary', '동의하고 참여합니다');
    const decline = el('button', 'secondary', '참여하지 않습니다');
    agree.onclick = onAgree;
    decline.onclick = onDecline;
    screen.append(agree, decline);
    return screen;
}

// 미동의 화면
export function declinedScreen(): HTMLElement {
    return textScreen('참여하지 않기로 했습니다', ['창을 닫아 주세요.']);
}

// 짧은 탐색 안내
export function guideScreen(onStart: () => void): HTMLElement {
    const screen = textScreen('안내', [
        '온라인 게시물과 제품에 대한 반응을 조사하는 연구입니다. 휴대폰으로 피드를 평소처럼 둘러본 뒤 이어지는 질문에 답해 주세요. 게시물은 위아래로, 한 게시물 안의 여러 이미지는 좌우로 넘길 수 있습니다.',
    ]);
    const start = el('button', 'primary', '둘러보기');
    start.onclick = () => {
        start.disabled = true;
        start.textContent = '준비 중…';
        onStart();
    };
    screen.append(start);
    return screen;
}

// 한 문항 화면. 기본 선택 없음, 건너뛰면 null
export function questionScreen(question: Question, onAnswer: (value: number | null) => void): HTMLElement {
    const screen = el('section', 'screen');
    const isScale = question.scaleLabels !== undefined;
    const list = el('div', isScale ? 'scale' : 'choices');
    const next = el('button', 'primary', '다음');
    const skip = el('button', 'link', '응답하지 않고 넘어가기');
    let selected: number | null = null;
    next.disabled = true;

    question.options.forEach((text, index) => {
        const label = el('label', 'option');
        const input = el('input');
        input.type = 'radio';
        input.name = question.key;
        input.onchange = () => {
            selected = index + 1;
            next.disabled = false;
        };
        label.append(input, el('span', '', text));
        list.append(label);
    });

    next.onclick = () => onAnswer(selected);
    skip.onclick = () => onAnswer(null);
    screen.append(el('h2', '', question.text), list);
    if (question.scaleLabels) {
        const [low, middle, high] = question.scaleLabels;
        const legend = el('div', 'legend');
        legend.append(el('span', '', `1 ${low}`), el('span', '', `4 ${middle}`), el('span', '', `7 ${high}`));
        screen.append(legend);
    }
    screen.append(next, skip);
    return screen;
}

// 완료 화면: 암호문과 가상 광고 설명
export function doneScreen(id: string, version: string, lines: string[]): HTMLElement {
    const screen = el('section', 'screen done');
    screen.append(
        el('h2', '', '응답이 끝났습니다'),
        el('p', '', `아래 문자열이 모두 보이게 화면을 캡처해 주세요. 한 화면에 안 들어오면 나눠서 캡처해 주세요. ${submitGuide}`),
        el('pre', 'result', [`ID ${id}  VER ${version}`, ...lines].join('\n')),
        el('p', 'debrief', `방금 본 광고는 연구를 위해 만든 가상 광고이며, ‘${productName}’는 실제로 판매하는 제품이 아닙니다.`),
    );
    return screen;
}
