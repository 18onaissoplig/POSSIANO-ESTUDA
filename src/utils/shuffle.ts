import { AttemptRecord, ErrorEntry, Question } from '../types';

/**
 * Pure Fisher-Yates shuffle returning a new randomly ordered array.
 */
export function shuffleQuestions<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns the set of question IDs that are currently blocked from normal training cycles
 * and must be handled exclusively in the Caderno de Erros until mastered:
 * 1. Any question present in `errors` with `mastered === false`.
 * 2. Any question whose most recent attempt in `attempts` was wrong (`correct === false`),
 *    unless it has been explicitly marked `mastered === true` in `errors`.
 */
export function getBlockedWrongIds(
  errors: Record<string, ErrorEntry>,
  attempts: AttemptRecord[]
): Set<string> {
  const blocked = new Set<string>();

  // 1. Active (unmastered) entries in Caderno de Erros
  for (const entry of Object.values(errors)) {
    if (!entry.mastered) {
      blocked.add(entry.questionId);
    }
  }

  // 2. Fallback guard against out-of-sync/legacy history: check each question's latest attempt
  const latestByQuestion = new Map<string, AttemptRecord>();
  for (const attempt of attempts) {
    const prev = latestByQuestion.get(attempt.questionId);
    if (!prev || attempt.timestamp >= prev.timestamp) {
      latestByQuestion.set(attempt.questionId, attempt);
    }
  }

  for (const [questionId, latest] of latestByQuestion.entries()) {
    if (!latest.correct && errors[questionId]?.mastered !== true) {
      blocked.add(questionId);
    }
  }

  return blocked;
}

/**
 * Selects training questions in random order:
 * - Strictly EXCLUDES any previously wrong question that has not been mastered yet
 *   (redirected exclusively to the Caderno de Erros).
 * - Prioritizes unseen questions first (shuffled randomly), so already-answered questions
 *   don't keep showing up at the top.
 * - Only cycles already-solved/mastered questions once no unseen eligible questions remain.
 */
export function buildTrainingQueue(
  pool: Question[],
  errors: Record<string, ErrorEntry>,
  attempts: AttemptRecord[],
  options?: { allowReview?: boolean }
): {
  questions: Question[];
  unseenQuestions: Question[];
  reviewQuestions: Question[];
  excludedWrongCount: number;
  unseenCount: number;
} {
  const blockedWrongIds = getBlockedWrongIds(errors, attempts);
  const attemptedIds = new Set(attempts.map((a) => a.questionId));

  // Filter out every question locked to Caderno de Erros
  const eligible = pool.filter((q) => !blockedWrongIds.has(q.id));
  const excludedWrongCount = pool.length - eligible.length;

  const unseenQuestions = shuffleQuestions(eligible.filter((q) => !attemptedIds.has(q.id)));
  const reviewQuestions = shuffleQuestions(eligible.filter((q) => attemptedIds.has(q.id)));

  // Never silently repeat already-answered questions unless explicitly requested
  const questions =
    unseenQuestions.length > 0
      ? unseenQuestions
      : options?.allowReview
        ? reviewQuestions
        : [];

  return {
    questions,
    unseenQuestions,
    reviewQuestions,
    excludedWrongCount,
    unseenCount: unseenQuestions.length,
  };
}
