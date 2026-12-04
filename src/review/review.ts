import '../style.css';
import { imageSize, imageUrl, stimuli, type Condition } from '../config/stimuli.ts';
import { el } from '../lib/dom.ts';

// 연구팀 검토용: 두 조건의 카드와 추적 영역을 나란히 보여준다 (기록 없음)
const app = document.querySelector<HTMLElement>('#app')!;

for (const condition of Object.keys(stimuli) as Condition[]) {
    const section = el('section', 'screen');
    section.append(el('h1', '', `조건 ${condition}`));
    stimuli[condition].forEach((card, index) => {
        const slide = el('div', 'slide review');
        const image = el('img');
        image.src = imageUrl(card.file);
        slide.append(image);
        for (const region of card.regions) {
            const box = el('div', 'region outline', region.name);
            box.style.left = `${(region.x / imageSize) * 100}%`;
            box.style.top = `${(region.y / imageSize) * 100}%`;
            box.style.width = `${(region.width / imageSize) * 100}%`;
            box.style.height = `${(region.height / imageSize) * 100}%`;
            slide.append(box);
        }
        section.append(el('p', '', `카드 ${index + 1}`), slide);
    });
    app.append(section);
}
