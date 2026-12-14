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
    question: 'Как называется город, в котором происходит действие Cyberpunk 2077?',
    options: ['Найт-Сити', 'Нью-Арк', 'Сан-Доминго', 'Лос-Анджелес'],
    answer: 0,
  },
  {
    id: 'q2',
    question: 'Кто является главным героем-наёмником по прозвищу «Ви»?',
    options: ['Виктор Вектор', 'Винсент/Валери', 'Джеки Уэллс', 'Такэмура'],
    answer: 1,
  },
  {
    id: 'q3',
    question: 'Какой корпорацией производится чип, попавший в голову главного героя?',
    options: ['Арасака', 'Милитех', 'Кан Тао', 'Биотехника'],
    answer: 0,
  },
  {
    id: 'q4',
    question: 'Как зовут цифрового призрака, поселившегося в сознании Ви?',
    options: ['Джонни Сильверхенд', 'Адам Смэшер', 'Роуг Амендиарес', 'Керри Юро'],
    answer: 0,
  },
  {
    id: 'q5',
    question: 'Как называется рок-группа Джонни Сильверхенда?',
    options: ['Samurai', 'Us Cracks', 'Dead Cells', 'Necromancers'],
    answer: 0,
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
