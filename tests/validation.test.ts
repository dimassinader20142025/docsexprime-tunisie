import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isSafeHttpUrl,
  isValidRubricId,
  validateAdvisorInput,
  validateQuestionInput,
} from '../src/server/validation';

test('question validation trims text and accepts optional demographics', () => {
  const result = validateQuestionInput({
    question: '  Une question  ',
    language: 'ar',
    authorAge: '18',
    authorGender: 'autre',
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.value, {
      question: 'Une question',
      language: 'ar',
      authorAge: 18,
      authorGender: 'autre',
    });
  }
});

test('question validation rejects missing, oversized, and invalid fields', () => {
  assert.equal(validateQuestionInput({}).ok, false);
  assert.equal(validateQuestionInput({ question: 'x'.repeat(4001) }).ok, false);
  assert.equal(validateQuestionInput({ question: 'Question', language: 'de' }).ok, false);
  assert.equal(validateQuestionInput({ question: 'Question', authorAge: 9 }).ok, false);
  assert.equal(validateQuestionInput({ question: 'Question', authorGender: 'non_precise' }).ok, false);
});

test('advisor validation limits history and normalizes assistant roles', () => {
  const history = Array.from({ length: 25 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    text: `Message ${index}`,
  }));

  const result = validateAdvisorInput({ prompt: '  Bonjour  ', language: 'fr', history });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.prompt, 'Bonjour');
    assert.equal(result.value.history.length, 20);
    assert.equal(result.value.history.every((item) => item.role === 'user' || item.role === 'model'), true);
    assert.equal(result.value.history.some((item) => item.role === 'model'), true);
  }
});

test('URL and rubric validation blocks unsafe or unknown values', () => {
  assert.equal(isSafeHttpUrl('/images/article.jpg'), true);
  assert.equal(isSafeHttpUrl('images/article.jpg'), true);
  assert.equal(isSafeHttpUrl('https://example.com/article'), true);
  assert.equal(isSafeHttpUrl('//example.com/article'), false);
  assert.equal(isSafeHttpUrl('/\\example.com/article'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:image/svg+xml,<svg/>'), false);
  assert.equal(isSafeHttpUrl('https://example.com/\narticle'), false);
  assert.equal(isValidRubricId('body'), true);
  assert.equal(isValidRubricId('unknown'), false);
});
