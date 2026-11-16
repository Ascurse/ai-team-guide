// Состояние виджетов в число для их фигур Hairline: без DOM, чтобы проверять в node
import { MAX_TURNS, PER_TURN, PRICES } from './sim.js';

// Лист стопки — ход истории в контексте; после /compact выжимка занимает несколько листов
export const stackSheets = (step) => Math.min(MAX_TURNS, Math.max(1, Math.round(step.hist / PER_TURN)));

const BY_PRICE = Object.keys(PRICES).sort((a, b) => PRICES[a][0] - PRICES[b][0]);
export const weightIndex = (model) => BY_PRICE.indexOf(model);

export const guessSharpness = (mode) => (mode === 'known' ? 1 : 0);
