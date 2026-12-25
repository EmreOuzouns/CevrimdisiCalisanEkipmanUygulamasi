import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const scenariosDir = path.join(rootDir, 'test_senaryolari');
const cliEntry = path.join(rootDir, 'cli', 'dist', 'main.js');

const files = fs.readdirSync(scenariosDir).sort();
const prefixes = files
  .filter((name) => name.endsWith('_komutlar.jsonl'))
  .map((name) => name.replace(/_komutlar\.jsonl$/, ''));

assert.ok(prefixes.length > 0, 'test_senaryolari altinda senaryo bulunamadi');

for (const prefix of prefixes) {
  const startPath = path.join(scenariosDir, `${prefix}_baslangic.json`);
  const cmdPath = path.join(scenariosDir, `${prefix}_komutlar.jsonl`);
  const expectedPath = path.join(scenariosDir, `${prefix}_beklenen.jsonl`);

  const actualLines = execFileSync(process.execPath, [cliEntry, startPath, cmdPath], {
    encoding: 'utf8'
  })
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  const expectedLines = fs
    .readFileSync(expectedPath, 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  assert.equal(
    actualLines.length,
    expectedLines.length,
    `${prefix}: satir sayisi uyusmuyor (${actualLines.length} != ${expectedLines.length})`
  );

  for (let i = 0; i < expectedLines.length; i++) {
    assert.deepEqual(
      JSON.parse(actualLines[i]),
      JSON.parse(expectedLines[i]),
      `${prefix}: satir ${i + 1} beklenenle uyusmuyor`
    );
  }

  console.log(`PASS ${prefix} (${expectedLines.length} satir)`);
}

console.log(`Toplam ${prefixes.length} senaryo dogrulandi.`);
