export type Condition = 'A' | 'B';

export type RegionName = 'graph' | 'evidence';

// 좌표는 원본 1080x1080 이미지 기준 픽셀
export interface Region {
    name: RegionName;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Card {
    file: string;
    regions: Region[];
}

export const imageSize = 1080;

// 주의: 영역 좌표는 이미지에서 직접 잰 임시값. 광고 담당자 확인 필요
const coverCard: Card = { file: 's1.png', regions: [] };
const ingredientCard: Card = { file: 's2.png', regions: [] };
const targetCard: Card = { file: 's4.png', regions: [] };
const guideCard: Card = { file: 's5.png', regions: [] };

// 조건에 따라 달라지는 것은 이 목록뿐이다
export const stimuli: Record<Condition, Card[]> = {
    A: [
        coverCard,
        {
            file: 'k7.png',
            regions: [
                { name: 'graph', x: 50, y: 283, width: 980, height: 404 },
                { name: 'evidence', x: 50, y: 703, width: 980, height: 358 },
            ],
        },
        ingredientCard,
        targetCard,
        guideCard,
        { file: 'm2.png', regions: [] },
    ],
    B: [
        coverCard,
        { file: 'q9.png', regions: [{ name: 'graph', x: 50, y: 283, width: 980, height: 404 }] },
        ingredientCard,
        targetCard,
        guideCard,
        { file: 't4.png', regions: [{ name: 'evidence', x: 50, y: 603, width: 980, height: 358 }] },
    ],
};

// 이미지 상대 경로
export const imageUrl = (file: string): string => `./stimuli/${file}`;
