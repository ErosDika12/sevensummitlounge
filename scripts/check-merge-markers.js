#!/usr/bin/env node
// Fails (exit 1) if any tracked or staged text file contains a git merge-conflict marker.
// Run before every commit and push: node scripts/check-merge-markers.js
const { execSync } = require('child_process');
const fs = require('fs');

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !/node_modules|\/dist\/|\.(png|jpe?g|webp|gif|mp4|webm|mov|ttf|woff2?|ico|db)$/i.test(f) && fs.existsSync(f));

const MARKER = /^(<{7}( |$)|={7}$|>{7}( |$))/;
const hits = [];
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (MARKER.test(line)) hits.push(`${file}:${i + 1}: ${line.slice(0, 40)}`);
  });
}
// A badly resolved conflict can also drop a brace without leaving a marker: check CSS balance.
for (const file of files.filter((f) => f.endsWith('.css'))) {
  const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const balance = (text.match(/{/g) || []).length - (text.match(/}/g) || []).length;
  if (balance !== 0) hits.push(`${file}: unbalanced braces (${balance > 0 ? '+' : ''}${balance})`);
}
if (hits.length) {
  console.error(`MERGE MARKERS FOUND (${hits.length}):\n${hits.join('\n')}`);
  process.exit(1);
}
console.log(`No merge-conflict markers in ${files.length} files.`);
