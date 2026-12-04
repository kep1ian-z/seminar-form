// 화면 표시 시간 누적기. DOM과 분리되어 있고 시각(ms)은 호출자가 넘긴다

export interface TargetStats {
    firstAt: number | null;
    lastLeftAt: number | null;
    totalMs: number;
    entries: number;
    maxRatio: number;
}

export interface TrackerData {
    targets: Record<string, TargetStats>;
}

export const visibleThreshold = 0.5;

export class Tracker {
    data: TrackerData;
    private active = true;
    private visible = new Set<string>();
    private since = new Map<string, number>();

    constructor(data: TrackerData = { targets: {} }) {
        this.data = data;
    }

    // 대상의 통계를 가져오거나 만든다
    private stats(key: string): TargetStats {
        this.data.targets[key] ??= { firstAt: null, lastLeftAt: null, totalMs: 0, entries: 0, maxRatio: 0 };
        return this.data.targets[key];
    }

    // 표시 비율 갱신. 50% 이상이면 표시 중으로 본다
    setRatio(key: string, ratio: number, now: number): void {
        const stats = this.stats(key);
        stats.maxRatio = Math.max(stats.maxRatio, ratio);
        const isVisible = ratio >= visibleThreshold - 0.001;
        if (isVisible === this.visible.has(key)) {
            return;
        }
        if (isVisible) {
            this.visible.add(key);
            stats.entries += 1;
            stats.firstAt ??= now;
            if (this.active) {
                this.since.set(key, now);
            }
        } else {
            this.close(key, now);
            this.visible.delete(key);
            stats.lastLeftAt = now;
        }
        this.updateTogether(now);
    }

    // 그래프와 근거 블록의 동시 표시를 별도 대상으로 누적한다
    private updateTogether(now: number): void {
        const together = this.visible.has('graph') && this.visible.has('evidence');
        if (together !== this.visible.has('both')) {
            this.setRatio('both', together ? 1 : 0, now);
        }
    }

    // 진행 중인 구간을 합산하고 닫는다
    private close(key: string, now: number): void {
        const start = this.since.get(key);
        if (start !== undefined) {
            this.stats(key).totalMs += now - start;
            this.since.delete(key);
        }
    }

    // 탭 활성 상태 변경. 비활성 동안은 누적하지 않는다
    setActive(active: boolean, now: number): void {
        if (active === this.active) {
            return;
        }
        this.active = active;
        for (const key of this.visible) {
            if (active) {
                this.since.set(key, now);
            } else {
                this.close(key, now);
            }
        }
    }

    // 지금까지의 시간을 반영한다 (저장 직전 호출)
    flush(now: number): void {
        for (const key of [...this.since.keys()]) {
            this.close(key, now);
            this.since.set(key, now);
        }
    }

    // 모든 대상을 닫는다 (피드 종료)
    stop(now: number): void {
        for (const key of [...this.visible]) {
            this.setRatio(key, 0, now);
        }
    }
}
