import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIGURATOR_QUESTIONS } from '../src/app/marea-catalog/data/configurator.generated.ts';
import { MC35_QUESTION_ES } from '../preview/landing/mc35-question-es.ts';

test('every MC24 question has one nonempty Spanish translation', () => {
  assert.deepEqual(
    Object.keys(MC35_QUESTION_ES).sort(),
    CONFIGURATOR_QUESTIONS.map((question) => question.id).sort(),
  );
  for (const question of CONFIGURATOR_QUESTIONS) {
    assert.ok(
      typeof MC35_QUESTION_ES[question.id] === 'string' && MC35_QUESTION_ES[question.id].trim(),
    );
  }
});
