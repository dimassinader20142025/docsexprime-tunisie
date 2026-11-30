import { RubricId } from '../types';

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const LANGUAGES = new Set(['fr', 'ar', 'en']);
const GENDERS = new Set(['femme', 'homme', 'autre']);
const RUBRICS = new Set<RubricId>(['body', 'relations', 'standards', 'protection', 'abuse', 'mental_health']);

export interface QuestionInput {
  question: string;
  language: 'fr' | 'ar' | 'en';
  authorAge?: number;
  authorGender?: string;
}

export function validateQuestionInput(body: unknown): ValidationResult<QuestionInput> {
  const input = body && typeof body === 'object' ? body as Record<string, unknown> : {};
  if (typeof input.question !== 'string' || !input.question.trim()) {
    return { ok: false, error: 'Question text is required' };
  }
  if (input.question.length > 4000) {
    return { ok: false, error: 'Question must be 4000 characters or fewer' };
  }

  const language = input.language ?? 'fr';
  if (typeof language !== 'string' || !LANGUAGES.has(language)) {
    return { ok: false, error: 'Unsupported language' };
  }

  let authorAge: number | undefined;
  if (input.authorAge !== undefined && input.authorAge !== null && input.authorAge !== '') {
    const parsedAge = typeof input.authorAge === 'number' ? input.authorAge : Number(input.authorAge);
    if (!Number.isInteger(parsedAge) || parsedAge < 10 || parsedAge > 99) {
      return { ok: false, error: 'Age must be an integer between 10 and 99' };
    }
    authorAge = parsedAge;
  }

  let authorGender: string | undefined;
  if (input.authorGender !== undefined && input.authorGender !== null && input.authorGender !== '') {
    if (typeof input.authorGender !== 'string' || !GENDERS.has(input.authorGender)) {
      return { ok: false, error: 'Unsupported gender value' };
    }
    authorGender = input.authorGender;
  }

  return {
    ok: true,
    value: {
      question: input.question.trim(),
      language: language as QuestionInput['language'],
      authorAge,
      authorGender,
    },
  };
}

export interface AdvisorInput {
  prompt: string;
  language: 'fr' | 'ar' | 'en';
  history: Array<{ role: 'user' | 'model'; text: string }>;
}

export function validateAdvisorInput(body: unknown): ValidationResult<AdvisorInput> {
  const input = body && typeof body === 'object' ? body as Record<string, unknown> : {};
  if (typeof input.prompt !== 'string' || !input.prompt.trim()) {
    return { ok: false, error: 'Prompt is required' };
  }
  if (input.prompt.length > 6000) {
    return { ok: false, error: 'Prompt must be 6000 characters or fewer' };
  }

  const language = input.language ?? 'fr';
  if (typeof language !== 'string' || !LANGUAGES.has(language)) {
    return { ok: false, error: 'Unsupported language' };
  }

  const rawHistory = Array.isArray(input.history) ? input.history.slice(-20) : [];
  const history: AdvisorInput['history'] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.text !== 'string' || !candidate.text.trim() || candidate.text.length > 6000) continue;
    history.push({
      role: candidate.role === 'assistant' || candidate.role === 'model' ? 'model' : 'user',
      text: candidate.text.trim(),
    });
  }

  return {
    ok: true,
    value: { prompt: input.prompt.trim(), language: language as AdvisorInput['language'], history },
  };
}

export function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const candidate = value.trim();
  if (/[\\\u0000-\u001f\u007f]/.test(candidate)) return false;

  try {
    const base = new URL('https://docsexprime.local');
    const url = new URL(candidate, base);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return !candidate.startsWith('/') || url.origin === base.origin;
  } catch {
    return false;
  }
}

export function isValidRubricId(value: unknown): value is RubricId {
  return typeof value === 'string' && RUBRICS.has(value as RubricId);
}
