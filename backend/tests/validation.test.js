import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { validateTaskPayload } from '../src/utils/validation.js';

function validationStatus(payload) {
  const result = validateTaskPayload(payload);
  return result?.ok ?? result;
}

describe('U-01 · Données valides', () => {
  for (const priority of ['low', 'medium', 'high']) {
    test(`accepte la priorité ${priority}`, () => {
      const payload = { title: 'A', priority };
      assert.equal(validationStatus(payload), true);
    });
  }
});

describe('U-02 · Données invalides', () => {
  const task = { title: 'Lire le CDC', priority: 'medium', description: '' };
  const invalidCases = [
    ['un titre absent', { priority: task.priority, description: task.description }],
    ['un titre vide', { ...task, title: '' }],
    ['un titre avec seulement des espaces', { ...task, title: '   ' }],
    ['une priorité absente', { title: task.title, description: task.description }],
    ['une priorité invalide', { ...task, priority: 2 }],
  ];

  for (const [name, payload] of invalidCases) {
    test(`refuse ${name}`, () => {
      assert.equal(validationStatus(payload), false);
    });
  }
});
