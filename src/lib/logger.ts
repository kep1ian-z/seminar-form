import log from 'loglevel';

// 응답값과 결과 평문은 기록하지 않는다
log.setLevel('warn', false);

export const logger = log;
