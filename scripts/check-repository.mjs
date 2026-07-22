#!/usr/bin/env node

import { access, readFile } from 'node:fs/promises';

const requiredFiles = [
  '.editorconfig',
  '.env.example',
  '.gitattributes',
  '.github/CODEOWNERS',
  '.github/copilot-instructions.md',
  '.github/dependabot.yml',
  '.github/pull_request_template.md',
  '.github/workflows/ci.yml',
  '.github/workflows/pr-standards.yml',
  '.gitignore',
  '.husky/commit-msg',
  '.husky/pre-commit',
  '.nvmrc',
  'AGENTS.md',
  'CLAUDE.md',
  'README.md',
  'package-lock.json',
  'package.json',
];

function readField(content, label) {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = content.match(
    new RegExp(`^- \\*\\*${escapedLabel}:\\*\\* (.+)$`, 'm'),
  );
  return match?.[1]?.trim();
}

async function check() {
  const errors = [];

  await Promise.all(
    requiredFiles.map(async (file) => {
      try {
        await access(file);
      } catch {
        errors.push(`Missing required file: ${file}`);
      }
    }),
  );

  const [agents, claude, packageText] = await Promise.all(
    ['AGENTS.md', 'CLAUDE.md', 'package.json'].map((file) =>
      readFile(file, 'utf8').catch(() => ''),
    ),
  );

  const agentGoLive = readField(agents, 'Target go-live date');
  if (!agentGoLive)
    errors.push('Target go-live date must be stated in AGENTS.md.');

  const agentProduct = readField(agents, 'Product name');
  if (!agentProduct) errors.push('Product name must be stated in AGENTS.md.');

  if (!readField(agents, 'Historical data baseline')?.startsWith('None')) {
    errors.push(
      'AGENTS.md must explicitly state the current historical-data baseline.',
    );
  }
  if (!claude.includes('@AGENTS.md')) {
    errors.push('CLAUDE.md must import the canonical AGENTS.md instructions.');
  }

  try {
    const packageJson = JSON.parse(packageText);
    for (const script of [
      'check',
      'check:repo',
      'format:check',
      'lint',
      'test',
    ]) {
      if (!packageJson.scripts?.[script]) {
        errors.push(`package.json is missing the "${script}" script.`);
      }
    }
    if (!packageJson.private)
      errors.push('Repository tooling package must be private.');
  } catch {
    errors.push('package.json is not valid JSON.');
  }

  if (errors.length > 0) {
    for (const error of errors.sort())
      process.stderr.write(`ERROR: ${error}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `Repository contract verified (${requiredFiles.length} required files).\n`,
  );
}

await check();
