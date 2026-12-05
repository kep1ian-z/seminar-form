# 주탐세 설문 시스템(`seminar-form`) 프로그래밍 수정 명세서

기준 저장소: `kep1ian-z/seminar-form`  
작성일: 2026-12-05  
목적: 예비조사(인지적 인터뷰)에서 확인된 **광고 조기 이탈(Ad Blindness)** 문제를 해결하고, 실험 통제 및 행동 로그(메타데이터) 분석력을 강화하기 위한 코드 수정 체크리스트.

---

## 1. 수정 항목 한눈에 보기

| 번호 | 작업 구분 | 핵심 변경 내용 | 수정 대상 파일 |
|---|---|---|---|
| 1 | 안내문·동의서 | 시나리오 상황 부여 문구 추가 + 만 19세 이상 대상 명시 | `src/screens/screens.ts` |
| 2 | 카드 순서·좌표 | 그래프 카드 **3번 → 2번** 전진 배치 (`index 2 ↔ 1`) 및 추적 좌표 갱신 | `src/config/stimuli.ts`, `public/stimuli/*` |
| 3 | 피드 구성·실사화 | **일반 게시물 1개 → 광고 → 일반 게시물 2개** + 이모지 대신 실사 이미지 적용 | `src/feed/feed.ts`, `src/feed/preload.ts`, `src/style.css`, `public/feed/*` |
| 4 | 메타데이터 확장 | **피드 전체 체류시간(`feedSeconds`)**, 설문 소요시간(`surveySeconds`), **2번(그래프) 카드 도달·유효노출 지표** 추가 | `src/tracking/observe.ts`, `src/session/state.ts`, `src/result/payload.ts`, `tools/csv.ts` |
| 5 | 설문 문항 보완 | Q1·Q2 제품명 명시, `interest` 역할극 분리 문구, *(선택)* 법적 분류 오인 문항 추가 | `src/config/questions.ts`, `src/session/state.ts` |
| 6 | 제출 이탈 방지 | 구글 폼 **사전 입력 링크(Pre-filled URL)** 원클릭 연동 (복사 버튼은 백업 유지) | `src/config/study.ts`, `src/screens/screens.ts`, `src/main.ts` |
| 7 | 버전·세션 안전장치 | `s2` / `v2` 버전 업그레이드 + 구버전 `localStorage` 세션 자동 초기화 | `src/config/study.ts`, `src/session/state.ts` |
| 8 | 단위 테스트 갱신 | 카드 인덱스 변경(`index 2 → 1`) 및 CSV 헤더 변경에 맞춘 테스트 코드 수정 | `tests/unit/core.test.ts`, `tests/unit/collect.test.ts` |

---

## 2. 파일별 상세 수정 사항

### ① 안내문 상황 부여 및 동의서 연령 명시 (`src/screens/screens.ts`)

1. **`consentScreen` (연령 기준 추가)**
   - 첫 문단에 성인 대상임을 명시해 미성년자 응답 윤리 이슈를 예방합니다.
   ```ts
   '온라인 게시물과 제품에 대한 반응을 알아보는 대학 연구입니다. 만 19세 이상 성인을 대상으로 하며, 휴대폰 세로 화면으로 참여해 주세요.',
   ```

2. **`guideScreen` (시나리오 프레이밍 추가)**
   - 강제 열람 없이 타겟 소비자의 자연스러운 관심을 유도하는 문단을 넣습니다.
   ```ts
   export function guideScreen(onStart: () => void): HTMLElement {
       const screen = textScreen('안내', [
           '최근 체형·허리둘레 관리에 관심이 생겨 관련 식품을 알아보던 중, 평소처럼 SNS 피드를 둘러보고 있다고 상상해 주세요.',
           '휴대폰으로 피드를 자연스럽게 둘러본 뒤 맨 아래 [설문 시작]을 눌러 질문에 답해 주세요. 게시물은 위아래로, 한 게시물 안의 여러 이미지는 좌우로 넘길 수 있습니다.',
       ]);
       // ... 기존 버튼 로직 동일
   }
   ```

---

### ② 그래프 카드 2번↔3번 교체 및 좌표 동기화 (`src/config/stimuli.ts`)

1. **배열 순서 변경 (`index 1`에 그래프 카드 배치)**
   - 기존 `card2`(`s2.png`)와 그래프 카드(`k7.png` / `q9.png`)의 순서를 맞바꿉니다.
   - *(주의)* 카드 디자인 내부에 `02`, `03` 번호 텍스트나 앞뒤 문맥 지시어가 있다면 이미지도 함께 수정해야 합니다.
   - A(`k7.png`)와 B(`q9.png`)의 그래프 상단 `y` 좌표를 동일하게 맞춘 새 이미지를 넣을 경우, 아래 `regions`의 `x, y, width, height`(원본 `1080x1080` 기준 픽셀)를 실제 이미지에 맞춰 업데이트합니다.

   ```ts
   export const stimuli: Record<Condition, Card[]> = {
       A: [
           card1,
           {
               file: 'k7.png', // 새 2번 카드 (그래프 + 상세 연구 근거)
               regions: [
                   { name: 'graph', x: 50, y: 283, width: 980, height: 404 },    // 최종 이미지 실측값으로 갱신
                   { name: 'evidence', x: 50, y: 703, width: 980, height: 343 }, // 최종 이미지 실측값으로 갱신
               ],
           },
           card2, // 기존 s2.png → 새 3번 카드로 이동
           card4,
           card5,
           { file: 'm2.png', regions: [] },
       ],
       B: [
           card1,
           {
               file: 'q9.png', // 새 2번 카드 (그래프만, y좌표 A와 통일 권장)
               regions: [{ name: 'graph', x: 50, y: 283, width: 980, height: 404 }], // 최종 이미지 실측값으로 갱신
           },
           card2, // 기존 s2.png → 새 3번 카드로 이동
           card4,
           card5,
           {
               file: 't4.png', // 6번 카드 (Q&A + 상세 연구 근거)
               regions: [{ name: 'evidence', x: 50, y: 603, width: 980, height: 343 }], // 최종 이미지 실측값으로 갱신
           },
       ],
   };
   ```
   - 수정 후 반드시 `npm run dev` 상태에서 `http://localhost:5173/review.html`을 열어 빨간색 `graph`, `evidence` 박스가 텍스트·그래프 영역에 정확히 겹치는지 눈으로 확인합니다.

---

### ③ 일반 피드 `1개 / 광고 / 2개` 변경 및 실사 이미지 적용 (`src/feed/feed.ts`, `src/feed/preload.ts`, `src/style.css`)

1. **일반 게시물 데이터 및 DOM 변경 (`src/feed/feed.ts`)**
   - `public/feed/f1.jpg`, `f2.jpg`, `f3.jpg` (정사각형 `1:1`, 각 200~300KB 이하, **운동·다이어트·식품과 무관한 일상 사진** 3장)을 추가합니다.
   - `fillerPosts`를 3개로 줄이고 이모지 박스 대신 `<img>`를 렌더링합니다.
   - 피드 조립 순서를 **`fillerPost(0)` → `ad` → `fillerPost(1)` → `fillerPost(2)` → `end`**로 바꿉니다.

   ```ts
   const fillerPosts = [
       { account: 'daily_walk', file: './feed/f1.jpg', text: '퇴근길 산책. 바람이 선선해서 좋았다.' },
       { account: 'cafe_note', file: './feed/f2.jpg', text: '오후 카페. 창가 자리 성공!' },
       { account: 'room_log', file: './feed/f3.jpg', text: '주말에 책상 정리하고 화분 하나 들였어요.' },
   ];

   function fillerPost(index: number): HTMLElement {
       const post = fillerPosts[index];
       const article = el('article', 'post');
       const image = el('img', 'fillerPhoto');
       image.src = post.file;
       image.alt = `일반 게시물 ${index + 1}`;
       image.draggable = false;
       article.append(postHeader(post.account), image, el('p', 'caption', post.text));
       return article;
   }

   // buildFeed() 하단 배치 변경: 앞 1개, 광고, 뒤 2개
   root.append(fillerPost(0), ad, fillerPost(1), fillerPost(2), end);
   ```

2. **스타일 추가 (`src/style.css`)**
   - `.fillerPhoto { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }` 추가.

3. **프리로드 연동 (`src/feed/preload.ts`)**
   - 일반 게시물 실사 이미지 3장도 `guideScreen`에서 미리 불러오도록 포함하면 모바일에서 광고만 먼저 뜨는 현상을 막을 수 있습니다.

---

### ④ 메타데이터 변경: 2번 카드 도달 기준 + 피드 전체 체류시간 추가

#### 4-1. 피드 전체 활성 체류 시간 기록 (`src/tracking/observe.ts`)
기존 `Tracker`는 탭이 비활성화된 시간(`visibilitychange`)을 자동으로 빼주는 장점이 있습니다. 별도 타이머를 새로 짤 필요 없이, `observeFeed` 시작 시 `'feed'` 타겟을 활성화(`ratio = 1`)하고 종료 시 `tracker.stop(now())`이 닫아주게 하면 **탭 이탈 시간을 제외한 순수 피드 체류 시간**이 `t.feed`에 `0.1초` 단위로 자동 기록됩니다.

```ts
// src/tracking/observe.ts 내부 observeFeed() 시작 직후 1줄 추가
tracker.setActive(document.visibilityState === 'visible', now());
tracker.setRatio('feed', 1, now()); // 피드 화면 진입 ~ '설문 시작' 클릭까지 활성 시간 누적
```

또한 설문 시작 시점 기록을 위해 `[설문 시작]` 클릭 시 이벤트를 하나 남깁니다 (`src/main.ts`의 `showFeed`):
```ts
view.startButton.onclick = () => {
    stopTracking();
    addEvent(session, 'surveyStart'); // 피드 종료·설문 진입 시점(경과 초) 기록
    history.pushState(null, '');
    next();
};
```

#### 4-2. CSV 추출 열 업데이트 (`tools/csv.ts`)
1. `targetNames` 맨 앞에 `'feed'`를 추가해 `feedSeconds`(피드 전체 활성 체류 시간) 열을 생성합니다.
2. 그래프 카드가 **3번 → 2번(`card2`)**으로 바뀌었으므로, 분석 편의를 위해 **`graphCardReached`**(`card2` 진입 횟수 > 0 여부)와 **`graphCardValid15s`**(`card2` 누적 노출 ≥ 1.5초 여부), 그리고 **`surveySeconds`**(`submit` 시각 − `surveyStart` 시각) 열을 바로 뽑아줍니다.

```ts
// tools/csv.ts
const targetNames = ['feed', 'ad', 'card1', 'card2', 'card3', 'card4', 'card5', 'card6', 'graph', 'evidence', 'both'];

export const resultHeader = [
    'id', 'condition', 'surveyVersion', 'stimulusVersion', 'startedAtUtc',
    'q1', 'q2', 'q3', 'interest', 'age',
    ...targetNames.map((name) => `${name}Seconds`),
    'surveySeconds',
    'graphCardReached',   // 새 2번(그래프) 카드 도달 여부 (1 / 0)
    'graphCardValid15s',  // 새 2번(그래프) 카드 1.5초 이상 노출 여부 (1 / 0)
    'maxCard', 'cardPath', 'failedImages', 'events', 'rawJson',
];

export function toRow(json: string): (string | number | null)[] {
    const data = JSON.parse(json);
    const seconds = targetNames.map((name) => (data.t[name] ? data.t[name][2] / 10 : null));
    const shown = targetNames.slice(2, 8).flatMap((name, index) => (data.t[name]?.[3] > 0 ? [index + 1] : []));

    // 설문 소요 시간(초): submit 이벤트 경과초 - surveyStart 이벤트 경과초
    const findEv = (type: string) => data.ev?.find((e: [string, number, string]) => e[0] === type)?.[1] ?? null;
    const surveyStartSec = findEv('surveyStart');
    const submitSec = findEv('submit');
    const surveySeconds = surveyStartSec !== null && submitSec !== null ? submitSec - surveyStartSec : null;

    // 2번 카드(그래프 카드) 도달 및 1.5초(15 * 0.1s) 이상 유효 열람 여부
    const card2Entries = data.t.card2?.[3] ?? 0;
    const card2TenthSec = data.t.card2?.[2] ?? 0;
    const graphCardReached = card2Entries > 0 ? 1 : 0;
    const graphCardValid15s = card2TenthSec >= 15 ? 1 : 0;

    return [
        data.id, data.c, data.sv, data.mv, data.at,
        ...data.a,
        ...seconds,
        surveySeconds,
        graphCardReached,
        graphCardValid15s,
        shown.length > 0 ? Math.max(...shown) : null,
        data.path.join('>'), data.fail.join(' '), JSON.stringify(data.ev), json,
    ];
}
```
> **주의 (`shown` 슬라이스 인덱스):** `targetNames` 앞에 `'feed'`가 추가되어 `card1~card6`의 위치가 `slice(1, 7)`에서 **`slice(2, 8)`**로 한 칸 밀렸으니 반드시 위 코드처럼 맞춰야 `maxCard`가 정확히 계산됩니다.

---

### ⑤ 설문 문항 보완 (`src/config/questions.ts`, `src/session/state.ts`)

1. **필수 수정 (`q1`, `q2`, `interest` 문구 명확화)**
   ```ts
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
   // q3 기존 유지 (필요 시 '참가자에게 직접 섭취시켜 시험한 대상'으로 명확화 가능)
   interest: {
       key: 'interest',
       text: '(처음에 상상한 상황과 별개로) 평소 실제로 체중·허리둘레 관리를 위한 식품이나 보충제에 얼마나 관심이 있습니까?',
       options: sevenPoints,
       scaleLabels: ['전혀 없다', '보통이다', '매우 많다'],
   },
   ```

2. **(선택 추천) 법적 식품 분류 인지 문항 `q4` 추가 시 함께 바꿀 곳**
   - `src/config/questions.ts`: `QuestionKey`에 `'q4'` 추가, 문항 정의 *(예: `방금 본 ‘VERDELAB GLP-1 CONTROL’은 법적으로 어느 분류의 제품이라고 생각하십니까?` → `['일반식품', '식약처 인정 건강기능식품', '의약품', '잘 모르겠다']`)*
   - `src/session/state.ts`: `stages` 배열의 `'q3'` 뒤에 `'q4'` 추가, `createSession()`의 `answers` 초기값에 `q4: null` 추가
   - `src/result/payload.ts`: `a: [q1, q2, q3, q4, interest, age]` 배열에 추가
   - `tools/csv.ts`: `resultHeader`의 `'q3'` 뒤에 `'q4'` 추가

---

### ⑥ 구글 폼 사전 입력 링크(Pre-filled URL) 연동 (`src/config/study.ts`, `src/screens/screens.ts`)

1. **구글 폼 `entry` 번호 확인 방법**
   - 구글 폼 편집 화면 우측 상단 `⋮` 메뉴 → **미리 채워진 링크 받기** 클릭 → 아무 글자(예: `TEST`) 입력 후 **링크 생성** → 복사된 URL에서 `https://docs.google.com/forms/d/e/.../viewform?usp=pp_url&entry.123456789=TEST` 형태의 URL과 `entry.숫자`를 확인합니다.

2. **코드 적용 (`src/config/study.ts`, `src/screens/screens.ts`)**
   ```ts
   // src/config/study.ts
   export const submitFormViewUrl = 'https://docs.google.com/forms/d/e/<폼_고유_ID>/viewform';
   export const submitEntryKey = 'entry.<확인한_숫자>'; // 미설정('')이면 기존 submitUrl로 폴백
   ```
   ```ts
   // src/screens/screens.ts
   function submitLink(fullText: string): HTMLAnchorElement {
       const link = el('a', 'submitLink', '1. 제출 폼 열기 (자동 입력됨 — 폼에서 제출만 누르세요)');
       link.href = submitEntryKey
           ? `${submitFormViewUrl}?usp=pp_url&${submitEntryKey}=${encodeURIComponent(fullText)}`
           : submitUrl;
       link.target = '_blank';
       link.rel = 'noopener noreferrer';
       return link;
   }
   ```
   - 암호문 전체 길이는 약 400~600자 내외라 URL 길이 제한(2,000~8,000자)에 전혀 걸리지 않으며, 기존 `결과 복사` 버튼은 “자동 입력이 비어 있을 때만 복사해서 붙여넣기” 보조 수단으로 아래에 남겨두면 안전합니다.

---

### ⑦ 버전 업그레이드 및 구버전 세션 충돌 방지 (`src/config/study.ts`, `src/session/state.ts`)

1. **버전 상수 변경 (`src/config/study.ts`)**
   ```ts
   export const surveyVersion = 's2';
   export const stimulusVersion = 'v2';
   ```

2. **`localStorage` 버전 불일치 시 초기화 (`src/session/state.ts`)**
   - **필수 버그 방지:** 현재 코드는 브라우저 `localStorage`에 예전(`s1`/`v1`) 세션이 남아 있으면 그대로 불러옵니다. 예비조사에 참여했던 기기나 팀원 폰에서 새 버전이 안 뜨거나 문항 키가 어긋날 수 있으므로 아래 조건을 추가합니다.
   ```ts
   export function loadSession(): Session {
       try {
           const saved = localStorage.getItem(storageKey);
           if (saved) {
               const parsed = JSON.parse(saved) as Session;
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
   ```

---

### ⑧ 단위 테스트 업데이트 (`tests/unit/core.test.ts`, `tests/unit/collect.test.ts`)

카드 위치를 3번(`index 2`)에서 **2번(`index 1`)**으로 옮기면 기존 테스트가 실패하므로 함께 고쳐야 합니다.

1. **`tests/unit/core.test.ts` (59행 부근)**
   ```ts
   it('2번과 6번 외의 카드는 동일하다', () => {
       stimuli.A.forEach((card, index) => {
           const same = hash(card.file) === hash(stimuli.B[index].file);
           expect(same).toBe(index !== 1 && index !== 5); // 기존 index !== 2 에서 1로 변경
       });
   });
   ```

2. **`tests/unit/collect.test.ts`**
   - `toRow` 테스트에 `feedSeconds`, `surveySeconds`, `graphCardReached`, `graphCardValid15s` 검증을 추가합니다.
   ```ts
   it('복호화한 결과를 표의 한 행으로 만든다', () => {
       const json = JSON.stringify({
           id: 'X', c: 'B', sv: 's2', mv: 'v2', at: 't',
           a: [1, null, 4, 2, 3],
           t: { feed: [0, 50, 45, 1, 100], card1: [0, 10, 15, 1, 100], card2: [10, 30, 20, 1, 100] },
           path: [1, 2], fail: [], ev: [['surveyStart', 5, ''], ['submit', 18, '']],
       });
       const row = toRow(json);
       expect(row.length).toBe(resultHeader.length);
       expect(row[resultHeader.indexOf('feedSeconds')]).toBe(4.5);
       expect(row[resultHeader.indexOf('surveySeconds')]).toBe(13);
       expect(row[resultHeader.indexOf('graphCardReached')]).toBe(1);
       expect(row[resultHeader.indexOf('graphCardValid15s')]).toBe(1);
       expect(row[resultHeader.indexOf('maxCard')]).toBe(2);
   });
   ```

---

## 3. 배포 전 최종 점검 순서

1. `npm run dev` 실행 후 `http://localhost:5173/review.html` 접속 → **조건 A/B 카드 순서(2번 그래프, 6번 Q&A) 및 빨간 영역 테두리 일치 확인**
2. `npm run test` 실행 → **단위 테스트 전체 통과 확인**
3. `npm run build && npm run preview` 실행 → 스마트폰(카카오톡·인스타그램 인앱 브라우저)으로 접속해 **시나리오 안내 → 실사 피드 스크롤 → 광고 스와이프 → 구글 폼 자동 입력 제출**까지 전 과정 1회 완주
4. 구글 폼 응답 CSV 다운로드 후 `npm run collect -- 응답.csv` 실행 → `results/results.csv`에 `feedSeconds`, `card2Seconds`, `graphCardReached`, `surveySeconds`가 정상 복호화되는지 확인
