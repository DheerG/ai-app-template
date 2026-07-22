#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const requiredSections = ['Why', 'What changed', 'Validation'];

const titlePattern =
  /^(feat|fix|docs|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9][a-z0-9._/-]*\))?!?: \S.{7,}$/;

function sectionContents(body) {
  const headings = [...body.matchAll(/^##[ \t]+(.+?)[ \t]*$/gm)];
  const sections = new Map();

  for (let index = 0; index < headings.length; index += 1) {
    const heading = headings[index];
    const start = heading.index + heading[0].length;
    const end = headings[index + 1]?.index ?? body.length;
    sections.set(heading[1].trim().toLowerCase(), body.slice(start, end));
  }

  return sections;
}

function meaningfulText(value) {
  return value
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^\s*[-*]\s+\[[ xX]\].*$/gm, '')
    .trim();
}

export function validatePullRequest({ body = '', title = '' }) {
  const errors = [];
  if (!titlePattern.test(title.trim())) {
    errors.push(
      'Title must use Conventional Commit form and a useful summary, for example "feat(auth): add passwordless sign-in".',
    );
  }

  const sections = sectionContents(body);
  for (const section of requiredSections) {
    const content = sections.get(section.toLowerCase());
    if (content === undefined) {
      errors.push(`Missing required section: ## ${section}`);
    } else if (meaningfulText(content).length < 8) {
      errors.push(
        `Section "${section}" needs a concrete answer; explain why if it is not applicable.`,
      );
    }
  }

  return errors;
}

async function main() {
  const eventPath = process.env.GITHUB_EVENT_PATH || process.argv[2];
  if (!eventPath) {
    throw new Error(
      'Pass a GitHub pull_request event JSON file or set GITHUB_EVENT_PATH.',
    );
  }

  const event = JSON.parse(await readFile(eventPath, 'utf8'));
  if (!event.pull_request)
    throw new Error('Event does not contain a pull_request.');

  const errors = validatePullRequest({
    body: event.pull_request.body || '',
    title: event.pull_request.title || '',
  });

  if (errors.length > 0) {
    for (const error of errors) process.stderr.write(`::error::${error}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    'Pull request title and description meet repository standards.\n',
  );
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || '')) {
  try {
    await main();
  } catch (error) {
    process.stderr.write(`::error::PR validation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
