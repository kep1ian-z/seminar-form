import type { Session } from '../session/state.ts';

// 결과에 담을 요약값. 시간 단위는 0.1초
export function buildPayload(session: Session) {
    const tenth = (ms: number | null) => (ms === null ? null : Math.round(ms / 100));
    const targets: Record<string, (number | null)[]> = {};
    for (const [key, stats] of Object.entries(session.tracking.targets)) {
        // [첫 진입, 마지막 이탈, 누적 표시, 진입 횟수, 최대 표시 비율(%)]
        targets[key] = [
            tenth(stats.firstAt),
            tenth(stats.lastLeftAt),
            tenth(stats.totalMs),
            stats.entries,
            Math.round(stats.maxRatio * 100),
        ];
    }
    const { q1, q2, q3, interest, age } = session.answers;
    return {
        id: session.id,
        c: session.condition,
        sv: session.surveyVersion,
        mv: session.stimulusVersion,
        at: new Date(session.startedAt).toISOString().slice(0, 16),
        a: [q1, q2, q3, interest, age],
        t: targets,
        path: session.cardPath,
        fail: session.failedImages,
        ev: session.events,
    };
}
