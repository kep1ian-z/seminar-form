import { effectName, ingredientName, productName } from './study.ts';

export type QuestionKey = 'q1' | 'q2' | 'q3' | 'interest' | 'age';

export interface Question {
    key: QuestionKey;
    text: string;
    options: string[];
    // 양 끝과 가운데 설명 (7점 문항)
    scaleLabels?: [string, string, string];
}

const sevenPoints = ['1', '2', '3', '4', '5', '6', '7'];

// 문항과 선택지 순서는 두 조건에서 동일하다. 저장값은 1부터 시작하는 선택지 번호
export const questions: Record<QuestionKey, Question> = {
    q1: {
        key: 'q1',
        text: `방금 피드 광고에서 본 ‘${productName}’ 제품의 구매를 고려할 의향이 어느 정도 있습니까?`,
        options: sevenPoints,
        scaleLabels: ['전혀 없다', '보통이다', '매우 높다'],
    },
    q2: {
        key: 'q2',
        text: `‘${productName}’ 제품이 ${effectName}를 낼 것이라고 어느 정도 기대하십니까?`,
        options: sevenPoints,
        scaleLabels: ['전혀 기대하지 않는다', '보통이다', '매우 기대한다'],
    },
    q3: {
        key: 'q3',
        text: '방금 본 광고에 소개된 연구는 다음 중 무엇의 효과를 직접 시험한 것입니까?',
        options: [
            `제품에 들어 있는 원료 ‘${ingredientName}’만`,
            `판매 제품인 ‘${productName}’ 자체만`,
            `원료 ‘${ingredientName}’과 판매 제품 ‘${productName}’를 각각 별도로 시험한 결과 모두`,
            '광고에 제시된 정보만으로는 판단하기 어렵다',
            '기억나지 않는다',
        ],
    },
    interest: {
        key: 'interest',
        text: '(처음에 상상한 상황과 별개로) 평소 실제로 체중·허리둘레 관리를 위한 식품이나 보충제에 얼마나 관심이 있습니까?',
        options: sevenPoints,
        scaleLabels: ['전혀 없다', '보통이다', '매우 많다'],
    },
    age: {
        key: 'age',
        text: '연령대를 선택해 주세요.',
        options: ['19세 이하', '20~24세', '25~29세', '30~39세', '40세 이상'],
    },
};
