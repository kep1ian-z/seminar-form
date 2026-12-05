// 제품·원료·효과와 안내 문구는 이 파일에서만 바꾼다
export const productName = 'VERDELAB GLP-1 CONTROL';
export const ingredientName = '카랄루마 핌브리아타 추출물';
export const effectName = '허리둘레 감소 효과';
export const accountName = 'verdelab_official';
export const surveyVersion = 's2';
// 광고 앞뒤의 일반 게시물 표시 여부. 결과를 구분할 수 있게 자극물 버전도 함께 바뀐다
export const showFillerPosts: boolean = false;
export const stimulusVersion = showFillerPosts ? 'v2' : 'v2n';
// 캡처 제출 경로와 연구자 정보 (동의·완료 화면에 표시)
export const submitUrl = 'https://forms.gle/ALoECV1isf9zwM597';
// 결과 자동 입력(사전 입력 링크)용. submitEntryKey가 ''이면 submitUrl을 그대로 연다
export const submitFormViewUrl =
    'https://docs.google.com/forms/d/e/1FAIpQLSegsHGbnZyKV4LKMFJDFQ17wbBuvWJYa0n8JWE7G8NIkgQvig/viewform';
export const submitEntryKey: string = 'entry.1160776164';
export const researcherNames = '김정우, 이윤건, 조은호, 추윤석';
export const researcherEmail = 'kep1er07@snu.ac.kr';
