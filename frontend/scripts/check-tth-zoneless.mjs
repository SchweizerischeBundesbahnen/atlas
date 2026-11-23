#!/usr/bin/env node
/**
 * Verifies that everything rendered by the zoneless-ready parts of the app (app shell + TTH module)
 * can run without zone.js: follows the relative and @atlas/form imports of every component and
 * directive reachable from those roots and fails if one of them still opts into
 * ChangeDetectionStrategy.Eager or depends on NgZone.
 *
 * ESLint only sees single files; this check also covers shared components that are pulled in
 * transitively (e.g. TTH -> table -> table-filter -> select).
 *
 * Usage: node scripts/check-tth-zoneless.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const pathAliases = { '@atlas/form': 'components/form/src/public-api.ts' };
const rootFiles = [
  'src/app/app.component.ts',
  ...listFiles('src/app/pages/tth').filter((file) => /\.(component|directive)\.ts$/.test(file)),
];
// Documented exceptions; keep this list short and explain why in the component itself
const allowedEager = new Set(['src/app/app.component.ts']);
const violationPatterns = [
  { pattern: /ChangeDetectionStrategy\.Eager/, reason: 'uses ChangeDetectionStrategy.Eager' },
  { pattern: /\bNgZone\b/, reason: 'depends on NgZone' },
];

function listFiles(directory) {
  return fs.readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(relativePath) : [relativePath];
  });
}

function resolveImport(fromFile, specifier) {
  let target;
  if (pathAliases[specifier]) {
    target = path.join(root, pathAliases[specifier]);
  } else if (specifier.startsWith('.')) {
    target = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }
  return [target, `${target}.ts`, path.join(target, 'index.ts')].find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  );
}

const importedBy = new Map();
const visited = new Set();
const violations = [];

function visit(file, parent) {
  if (visited.has(file) || file.endsWith('.spec.ts') || file.includes(`${path.sep}api${path.sep}`)) {
    return;
  }
  visited.add(file);
  importedBy.set(file, parent);
  const source = fs.readFileSync(file, 'utf8');

  if (/@(Component|Directive)\(/.test(source)) {
    for (const { pattern, reason } of violationPatterns) {
      const isAllowedEager = reason.includes('Eager') && allowedEager.has(path.relative(root, file));
      if (pattern.test(source) && !isAllowedEager) {
        violations.push({ file, reason });
      }
    }
  }
  for (const [, specifier] of source.matchAll(/from '([^']+)'/g)) {
    const resolved = resolveImport(file, specifier);
    if (resolved) {
      visit(resolved, file);
    }
  }
}

function importChain(file) {
  const chain = [];
  for (let current = file; current; current = importedBy.get(current)) {
    chain.push(path.relative(root, current));
  }
  return chain.join('\n      <- ');
}

rootFiles.forEach((file) => visit(path.join(root, file), undefined));

if (violations.length > 0) {
  console.error(`Zoneless check failed: ${violations.length} component(s) are not zoneless-ready:\n`);
  for (const { file, reason } of violations) {
    console.error(`  ${reason}:\n    ${importChain(file)}\n`);
  }
  process.exit(1);
}
console.log(`Zoneless check passed: ${visited.size} files reachable from the app shell and TTH module.`);
