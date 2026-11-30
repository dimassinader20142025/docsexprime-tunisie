import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAppPath, parseAppLocation } from '../src/utils/navigation';

test('parses all supported deep-link routes', () => {
  assert.equal(parseAppLocation('/').tab, 'home');
  assert.equal(parseAppLocation('/articles/article%201').articleId, 'article 1');
  assert.equal(parseAppLocation('/questions/question-1').questionId, 'question-1');
  assert.equal(parseAppLocation('/quizzes/quiz-1').quizId, 'quiz-1');
  assert.equal(parseAppLocation('/guidance').tab, 'decisions');
  assert.equal(parseAppLocation('/amel').tab, 'chat');
});

test('parses validated directory filters and falls back safely', () => {
  assert.equal(parseAppLocation('/centres?type=clinic').directoryFilter, 'clinic');
  assert.equal(parseAppLocation('/centres?type=unknown').directoryFilter, 'all');
  assert.equal(parseAppLocation('/unknown-route').tab, 'home');
});

test('builds encoded deep links that round-trip through the parser', () => {
  const articlePath = buildAppPath('articles', 'article 1');
  assert.equal(articlePath, '/articles/article%201');
  assert.equal(parseAppLocation(articlePath).articleId, 'article 1');
  assert.equal(buildAppPath('map', null, 'mental_health'), '/centres?type=mental_health');
  assert.equal(buildAppPath('qa'), '/questions');
});
