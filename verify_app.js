const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = __dirname;
const assert = (cond, msg) => {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`PASS: ${msg}`);
};

const requiredFiles = [
  'index.html',
  'styles.css',
  'app.js',
  'data/modules.js',
  'data/courses-students.js',
  'data/courses-teacher.js',
  'DESIGN.md',
  'SITE.md',
  'STATE.md',
  'assets/hero-xtool-m2.jpg',
  'assets/module-20w.jpg',
  'assets/module-3w-ir.jpg',
  'assets/module-inkjet.jpg',
  'assets/module-rotary.jpg'
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  const stat = fs.statSync(full);
  assert(stat.isFile() && stat.size > 0, `Exists & non-empty: ${rel} (${stat.size} B)`);
}

// Execute data scripts in isolated VM context
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['data/modules.js', 'data/courses-students.js', 'data/courses-teacher.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}

const mods = sandbox.window.XTOOL_MODULES;
const courses = [
  ...sandbox.window.XTOOL_COURSES_STUDENTS,
  ...sandbox.window.XTOOL_COURSES_TEACHER
];
const safety = sandbox.window.XTOOL_SAFETY;

assert(Array.isArray(mods) && mods.length === 4, `Exactly 4 modules (got ${mods.length})`);
assert(Array.isArray(courses) && courses.length === 40, `Exactly 40 courses (got ${courses.length})`);

const byStage = {};
const ids = new Set();
const issues = [];

for (const c of courses) {
  if (ids.has(c.id)) issues.push(`duplicate id: ${c.id}`);
  ids.add(c.id);
  byStage[c.stage] = (byStage[c.stage] || 0) + 1;
  for (const field of ['title', 'subtitle', 'goal', 'params', 'duration']) {
    if (!c[field] || !String(c[field]).trim()) issues.push(`${c.id} missing ${field}`);
  }
  for (const arr of ['materials', 'tools', 'steps', 'safety', 'modules']) {
    if (!Array.isArray(c[arr]) || c[arr].length === 0) issues.push(`${c.id} empty ${arr}`);
  }
}

for (const st of ['low', 'mid', 'high', 'teacher']) {
  assert(byStage[st] === 10, `Stage "${st}" has 10 courses (got ${byStage[st]})`);
}
assert(issues.length === 0, `Zero course schema issues (${issues.join('; ')})`);
assert(safety.quiz.length === 5, `Safety quiz has 5 questions (got ${safety.quiz.length})`);
assert(safety.bannedMaterials.length >= 5, `Banned materials has >= 5 entries (${safety.bannedMaterials.length})`);

// Syntax check app.js
execFileSync(process.execPath, ['--check', path.join(root, 'app.js')], { stdio: 'inherit' });
console.log('PASS: app.js syntax check passed');

// Check DOM ID wiring
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const dynamicIds = new Set(['resetFiltersBtn', 'nextQuizBtn', 'restartQuizBtn', 'doneQuizBtn', 'quizFeedback', 'overlayBackdrop']);
const refIds = [...new Set([...js.matchAll(/\$\('#([^']+)'\)/g)].map((m) => m[1]))];
const missing = refIds.filter((id) => !htmlIds.has(id) && !dynamicIds.has(id));
assert(missing.length === 0, `All static DOM IDs referenced in app.js exist in index.html (missing=${JSON.stringify(missing)})`);

// Check image references in HTML and modules.js
const imgRefs = new Set([
  ...[...html.matchAll(/src="(assets\/[^"]+)"/g)].map((m) => m[1]),
  ...mods.map((m) => m.image)
]);
for (const img of imgRefs) {
  assert(fs.existsSync(path.join(root, img)), `Image asset resolves: ${img}`);
}

console.log('ALL VERIFICATION CHECKS PASSED.');
