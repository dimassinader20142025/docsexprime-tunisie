import type { QAPair } from '../types';
import type { DBQuestion } from '../db';

export function toPublicQAPair(row: DBQuestion): QAPair {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer ?? undefined,
    language: row.language as QAPair['language'],
    authorAge: row.author_age ?? undefined,
    authorGender: row.author_gender ?? undefined,
    createdAt: row.created_at,
    answeredAt: row.answered_at ?? undefined,
  };
}

export function toClinicianQAPair(row: DBQuestion): QAPair {
  return {
    ...toPublicQAPair(row),
    clinicalNote: row.clinical_note ?? undefined,
  };
}
