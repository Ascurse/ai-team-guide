// Состояние схемных виджетов в число для их фигур Hairline: без DOM, чтобы проверять в node
import { TREE_NODES } from '../data/modeltree.js';
import { CYCLE_NODES } from '../data/cycle.js';

const LAYER_TOOLS = 1, LAYER_OUTPUTS = 2;

// Шаг говорит о том, кому уходит работа: тот же узел описывает строка под схемой
export const hubNode = (step) => TREE_NODES.findIndex((node) => node.id === step.nodes[1]);

export const cycleStation = (frame) => CYCLE_NODES.findIndex((node) => node.id === frame.node);

// Сообщение виджета говорит о выводах, если их приём включён или не включено ничего
export const spendFocus = (opts) => (!opts.outputs && opts.tools ? LAYER_TOOLS : LAYER_OUTPUTS);
