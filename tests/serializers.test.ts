import assert from 'node:assert/strict';
import test from 'node:test';
import type { DBQuestion } from '../src/db';
import { toClinicianQAPair, toPublicQAPair } from '../src/server/serializers';

const row: DBQuestion = {
  id: 'question-1',
  question: 'Question publique',
  answer: 'Réponse publique',
  language: 'fr',
  author_age: 20,
  author_gender: 'femme',
  clinical_note: 'Note clinique privée',
  created_at: '2026-11-30T10:00:00.000Z',
  answered_at: '2026-11-30T11:00:00.000Z',
};

test('public Q/A serialization excludes private clinical notes', () => {
  const result = toPublicQAPair(row);
  assert.equal(result.question, row.question);
  assert.equal(result.answer, row.answer);
  assert.equal(Object.hasOwn(result, 'clinicalNote'), false);
  assert.equal(JSON.stringify(result).includes(row.clinical_note), false);
});

test('clinician Q/A serialization retains private clinical notes', () => {
  const result = toClinicianQAPair(row);
  assert.equal(result.clinicalNote, row.clinical_note);
});
