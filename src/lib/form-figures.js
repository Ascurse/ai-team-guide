// Состояние форм и каталогов в числа для их фигур Hairline: без DOM, чтобы проверять в node

// Маска частей постановки: бит на каждую включённую часть
export const filledCount = (mask) => {
  let n = 0;
  for (let m = mask; m; m >>= 1) n += m & 1;
  return n;
};

// Рутина скилла по id кнопки; неизвестная — первая, как при загрузке
export const routineIndex = (routines, id) => Math.max(0, routines.findIndex((routine) => routine.id === id));

const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((part) => part.trim()).length;

// Сколько строк на вкладыше каждой части файла: имя, описание, шаги, границы
export const skillLines = (routine) => [1, sentences(routine.description), routine.steps.length, sentences(routine.limits)];

// Отмеченные в паке скиллы: по ним фигура выдвигает кассеты, их число ведёт фигуру
export const chosenSkills = (picks) => picks.filter((pick) => pick.checked).map((pick) => pick.id);

// Полка стойки инструментов по разделу фильтра: ноль — все разделы сразу
export const shelfIndex = (categories, id) => categories.findIndex((category) => category.id === id) + 1;
