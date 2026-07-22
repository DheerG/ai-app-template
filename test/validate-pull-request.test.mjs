import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  requiredSections,
  validatePullRequest,
} from '../scripts/validate-pull-request.mjs';

function validBody() {
  return `${requiredSections
    .map((section) => `## ${section}\n\nConcrete information for ${section}.`)
    .join('\n\n')}\n`;
}

test('accepts a complete pull request', () => {
  assert.deepEqual(
    validatePullRequest({
      title: 'feat(auth): add passwordless sign-in',
      body: validBody(),
    }),
    [],
  );
});

test('rejects a non-conventional title', () => {
  const errors = validatePullRequest({
    title: 'Add sign-in',
    body: validBody(),
  });
  assert.match(errors.join('\n'), /Conventional Commit/);
});

test('rejects template comments as incomplete', () => {
  const body = validBody().replace(
    'Concrete information for Why.',
    '<!-- Replace this prompt with a reason. -->',
  );
  const errors = validatePullRequest({
    title: 'docs: explain repository setup',
    body,
  });
  assert.match(errors.join('\n'), /Why/);
});
