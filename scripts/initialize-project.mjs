#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.cwd();

function usage() {
  return `Usage:
  npm run init:project -- --name "My Application" --go-live YYYY-MM-DD [options]

Required:
  --name          Human-readable product name
  --go-live       Target date in YYYY-MM-DD, or "not-scheduled"

Optional:
  --owner         GitHub owner such as @octocat or @my-org/my-team
  --slug          npm-safe repository slug (derived from --name by default)
  --description   One-line product purpose
  --help          Show this message
`;
}

export function parseArguments(argv) {
  const values = {};

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help') return { help: true };
    if (!argument.startsWith('--')) {
      throw new Error(`Unexpected argument: ${argument}`);
    }

    const key = argument.slice(2);
    if (!['name', 'go-live', 'owner', 'slug', 'description'].includes(key)) {
      throw new Error(`Unknown option: ${argument}`);
    }

    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${argument}`);
    }

    values[key] = value.trim();
    index += 1;
  }

  return values;
}

function toSlug(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 214);
}

function normalizeDate(value) {
  if (value.toLowerCase() === 'not-scheduled') return 'Not scheduled';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('--go-live must be YYYY-MM-DD or "not-scheduled".');
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${value}`);
  }

  return value;
}

function replaceField(content, label, value, file) {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^(- \\*\\*${escapedLabel}:\\*\\* ).*$`, 'm');
  if (!pattern.test(content)) {
    throw new Error(`Could not find "${label}" in ${file}.`);
  }
  return content.replace(pattern, (_match, prefix) => `${prefix}${value}`);
}

async function buildChanges(options) {
  if (!options.name) throw new Error('--name is required.');
  if (!options['go-live']) throw new Error('--go-live is required.');

  for (const [key, value] of Object.entries(options)) {
    if (typeof value === 'string' && /[\r\n]/.test(value)) {
      throw new Error(`--${key} must be a single line.`);
    }
  }

  const name = options.name;
  const goLive = normalizeDate(options['go-live']);
  const slug = options.slug || toSlug(name);
  if (!/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(slug)) {
    throw new Error('--slug must be a lowercase npm-safe name.');
  }

  if (
    options.owner &&
    !/^@[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\/[A-Za-z0-9][A-Za-z0-9_-]*)?$/.test(
      options.owner,
    )
  ) {
    throw new Error('--owner must look like @user or @organization/team.');
  }

  const files = new Map();
  for (const file of ['README.md', 'AGENTS.md', 'package.json']) {
    files.set(file, await readFile(resolve(root, file), 'utf8'));
  }

  files.set(
    'README.md',
    files.get('README.md').replace(/^# .+$/m, () => `# ${name}`),
  );

  let agents = replaceField(
    files.get('AGENTS.md'),
    'Product name',
    name,
    'AGENTS.md',
  );
  agents = replaceField(agents, 'Target go-live date', goLive, 'AGENTS.md');
  files.set('AGENTS.md', agents);

  const packageJson = JSON.parse(files.get('package.json'));
  packageJson.name = slug;
  if (options.description) packageJson.description = options.description;
  files.set('package.json', `${JSON.stringify(packageJson, null, 2)}\n`);

  try {
    const packageLock = JSON.parse(
      await readFile(resolve(root, 'package-lock.json'), 'utf8'),
    );
    packageLock.name = slug;
    if (packageLock.packages?.['']) packageLock.packages[''].name = slug;
    files.set('package-lock.json', `${JSON.stringify(packageLock, null, 2)}\n`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  if (options.owner) {
    files.set(
      '.github/CODEOWNERS',
      `# Default ownership. Add narrower rules below this line when needed.\n* ${options.owner}\n`,
    );
  }

  return { files, goLive, name, owner: options.owner, slug };
}

export async function initializeProject(options) {
  const result = await buildChanges(options);
  await Promise.all(
    [...result.files].map(([file, content]) =>
      writeFile(resolve(root, file), content, 'utf8'),
    ),
  );
  return result;
}

async function main() {
  try {
    const options = parseArguments(process.argv.slice(2));
    if (options.help) {
      process.stdout.write(usage());
      return;
    }

    const result = await initializeProject(options);
    process.stdout.write(
      `Initialized ${result.name} (${result.slug}); target go-live: ${result.goLive}.\n`,
    );
    if (!result.owner) {
      process.stdout.write(
        'CODEOWNERS is not active. Re-run with --owner or edit .github/CODEOWNERS.\n',
      );
    }
    process.stdout.write('Next: review AGENTS.md and run npm run check.\n');
  } catch (error) {
    process.stderr.write(
      `Initialization failed: ${error.message}\n\n${usage()}`,
    );
    process.exitCode = 1;
  }
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || '')) {
  await main();
}
