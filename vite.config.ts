import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// 본 조사 화면과 검토 화면을 별도 진입점으로 빌드한다
export default defineConfig({
    base: './',
    input: {
        main: resolve(import.meta.dirname, 'index.html'),
        review: resolve(import.meta.dirname, 'review.html'),
    },
});
