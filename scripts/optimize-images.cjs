#!/usr/bin/env node
const fs = require('fs');
const { spawnSync } = require('child_process');

const images = [
  'images/about/journey/journey-students-15k.png',
  'images/misc/magic-nest-class-flow.png',
  'images/misc/magic-nest-ai-hero.png',
  'images/about/journey/journey-students-1k.png',
  'images/methodology/step-2-match.png',
  'images/about/journey/journey-founded.png',
  'images/about/journey/journey-trophy.png',
  'images/misc/tuition-thumbnail.png',
  'images/methodology/step-1-diagnostic.png',
  'images/methodology/step-3-progress.png',
];

function commandExists(command) {
  const result = spawnSync('which', [command], { stdio: 'ignore' });
  return result.status === 0;
}

function needsRefresh(source, target) {
  if (!fs.existsSync(target)) return true;
  return fs.statSync(source).mtimeMs > fs.statSync(target).mtimeMs;
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`${command} failed: ${result.stderr || result.stdout}`);
  }
}

if (!commandExists('cwebp')) {
  throw new Error('cwebp is required to generate WebP assets.');
}

if (!commandExists('avifenc')) {
  throw new Error('avifenc is required to generate AVIF assets.');
}

let converted = 0;

for (const source of images) {
  if (!fs.existsSync(source)) {
    console.warn(`Skipping missing image: ${source}`);
    continue;
  }

  const webp = source.replace(/\.png$/, '.webp');
  const avif = source.replace(/\.png$/, '.avif');

  if (needsRefresh(source, webp)) {
    run('cwebp', ['-quiet', '-q', '82', source, '-o', webp]);
    converted += 1;
  }

  if (needsRefresh(source, avif)) {
    run('avifenc', ['-q', '46', '--speed', '6', source, avif]);
    converted += 1;
  }
}

console.log(`Optimized image variants ready (${converted} regenerated).`);
