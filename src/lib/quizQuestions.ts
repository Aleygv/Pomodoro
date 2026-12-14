/**
 * Cyberpunk 2077 easter-egg quiz.
 *
 * Replace `questions` with your own wording — the engine only cares about the
 * `answer` index and that `options` has 2–6 entries. Keep every question in
 * this single file so the rest of the app stays untouched.
 */
export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  /** Zero-based index into `options`. */
  answer: number;
};

export const CYBER_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    question:
      'Кто создал и запустил сетевой вирус «R.A.B.I.D.S.», который привёл к Обвалу данных (DataKrash) и уничтожению старого Киберпространства?',
    options: ['Альт Каннингем', 'Рейчел Бартмосс', 'Ричард Найт', 'Адам Смешер'],
    answer: 1,
  },
  {
    id: 'q2',
    question:
      'Как называется специальный биочип корпорации «Арасака», на котором записана энграмма Джонни Сильверхенда и который оказывается в голове у Ви?',
    options: ['Soulkiller («Душегуб»)', 'Relic', '«Брейнданс»', '«Сандевистан»'],
    answer: 1,
  },
  {
    id: 'q3',
    question:
      'Какое прозвище носит легендарный фиксер из «Посмертия» (Afterlife), которая помогла Ви организовать ограбление «Компэки Плаза»?',
    options: ['Панам Палмер', 'Джуди Альварес', 'Роуг Амендиарес', 'Эвелин Паркер'],
    answer: 2,
  },
  {
    id: 'q4',
    question:
      'Какие две гигантские холдинговые группы наняли «Арасаку» и «Милитех» во время борьбы за обанкротившийся конгломерат International Electromatics (что стало поводом для Четвёртой корпоративной войны)?',
    options: [
      'CINO и OTE',
      'Kang Tao и Petrochem',
      'Biotechnica и Trauma Team',
      'SovOil и Kang Tao',
    ],
    answer: 0,
  },
  {
    id: 'q5',
    question:
      'Кто является изначальным автором первой версии программы «Душегуб» (Soulkiller), которую «Арасака» отобрала и превратила в оружие?',
    options: ['Митихиро Арасака', 'Альт Каннингем', 'Рейчел Бартмосс', 'Андерс Хелльман'],
    answer: 1,
  },
];

export const QUIZ_PASS_SCORE = CYBER_QUIZ.length;

/** All questions must be answered correctly in one run. */
export function isQuizComplete(answers: Record<string, number>): boolean {
  return CYBER_QUIZ.every((question) => answers[question.id] === question.answer);
}

export function correctCount(answers: Record<string, number>): number {
  return CYBER_QUIZ.filter((question) => answers[question.id] === question.answer).length;
}
