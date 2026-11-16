// Счёт картотеки сжатия: без DOM, чтобы проверять в node
export const TURNS = 12;
export const PACKED_MIN = 2;
export const PACKED_MAX = 10;

export const clampPacked = (value) => Math.min(PACKED_MAX, Math.max(PACKED_MIN, Math.round(value)));

// Сводку нельзя достать по одному ходу: любая карточка блока отвечает его лицевой карточкой
export const picked = (card, packed) => (card >= 0 && card < packed ? packed - 1 : card);

export const verbatim = (packed) => TURNS - packed;

export function caption(card, packed, labels) {
  if (card < 0) return labels.rest;
  return card < packed ? labels.summary(packed) : labels.turn(card + 1);
}
