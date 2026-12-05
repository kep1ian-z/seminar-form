import { assignCondition, createParticipantId } from '../assignment/assign.ts';
import type { QuestionKey } from '../config/questions.ts';
import type { Condition } from '../config/stimuli.ts';
import { stimulusVersion, surveyVersion } from '../config/study.ts';
import { logger } from '../lib/logger.ts';
import type { TrackerData } from '../tracking/tracker.ts';

// 단계는 이 순서로 앞으로만 이동한다
export const stages = ['consent', 'guide', 'feed', 'q1', 'q2', 'q3', 'interest', 'age', 'done'] as const;

export type Stage = (typeof stages)[number];

export interface Session {
    id: string;
    condition: Condition;
    surveyVersion: string;
    stimulusVersion: string;
    stage: Stage;
    startedAt: number;
    // 미응답은 null
    answers: Record<QuestionKey, number | null>;
    tracking: TrackerData;
    // 카드 이동 순서 (1부터)
    cardPath: number[];
    currentCard: number;
    failedImages: number[];
    // [종류, 경과 초, 부가값]
    events: [string, number, string][];
    result: string | null;
}

const storageKey = 'surveySession';

// 새 참가자 상태를 만든다
function createSession(): Session {
    return {
        id: createParticipantId(),
        condition: assignCondition(),
        surveyVersion,
        stimulusVersion,
        stage: 'consent',
        startedAt: Date.now(),
        answers: { q1: null, q2: null, q3: null, interest: null, age: null },
        tracking: { targets: {} },
        cardPath: [],
        currentCard: 1,
        failedImages: [],
        events: [],
        result: null,
    };
}

// 같은 브라우저에서는 저장된 조건과 단계를 이어 간다
export function loadSession(): Session {
    try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            const parsed = JSON.parse(saved) as Session;
            // 이전 버전의 상태는 버리고 새로 시작한다
            if (parsed.surveyVersion === surveyVersion && parsed.stimulusVersion === stimulusVersion) {
                return parsed;
            }
        }
    } catch (error) {
        logger.warn('저장된 상태를 읽지 못함', error);
    }
    const session = createSession();
    saveSession(session);
    return session;
}

// 상태 저장
export function saveSession(session: Session): void {
    try {
        localStorage.setItem(storageKey, JSON.stringify(session));
    } catch (error) {
        logger.warn('상태 저장 실패', error);
    }
}

// 시작 이후 경과 시간(ms)
export function elapsed(session: Session): number {
    return Date.now() - session.startedAt;
}

// 상태 이벤트 기록. 결과 길이를 위해 개수를 제한한다
export function addEvent(session: Session, type: string, detail = ''): void {
    // 설문 소요시간 계산에 필요한 이벤트는 개수 제한과 무관하게 남긴다
    if (session.events.length < 40 || type === 'surveyStart' || type === 'submit') {
        session.events.push([type, Math.round(elapsed(session) / 1000), detail]);
    }
}

// 다음 단계로 이동
export function advance(session: Session): void {
    const index = stages.indexOf(session.stage);
    session.stage = stages[Math.min(index + 1, stages.length - 1)];
    saveSession(session);
}
