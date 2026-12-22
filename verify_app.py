import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))

def assert_true(cond, msg):
    if not cond:
        print(f"FAIL: {msg}")
        sys.exit(1)
    print(f"PASS: {msg}")

def main():
    required_files = [
        "index.html",
        "styles.css",
        "app.js",
        "data/modules.js",
        "data/courses-students.js",
        "data/courses-teacher.js",
        "DESIGN.md",
        "SITE.md",
        "STATE.md",
        "assets/hero-xtool-m2.jpg",
        "assets/module-20w.jpg",
        "assets/module-3w-ir.jpg",
        "assets/module-inkjet.jpg",
        "assets/module-rotary.jpg",
    ]
    for rel in required_files:
        p = os.path.join(ROOT, rel)
        assert_true(os.path.isfile(p) and os.path.getsize(p) > 0, f"File exists and non-empty: {rel}")

    # Verify JS data structure and counts using node if available
    node_script = r"""
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = process.argv[1];
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['data/modules.js', 'data/courses-students.js', 'data/courses-teacher.js']) {
  const code = fs.readFileSync(path.join(root, f), 'utf8');
  vm.runInContext(code, sandbox, { filename: f });
}
const mods = sandbox.window.XTOOL_MODULES;
const courses = [...sandbox.window.XTOOL_COURSES_STUDENTS, ...sandbox.window.XTOOL_COURSES_TEACHER];
const safety = sandbox.window.XTOOL_SAFETY;
const byStage = {};
const ids = new Set();
const issues = [];
for (const c of courses) {
  if (ids.has(c.id)) issues.push('Duplicate id: ' + c.id);
  ids.add(c.id);
  byStage[c.stage] = (byStage[c.stage] || 0) + 1;
  for (const field of ['title', 'subtitle', 'goal', 'params', 'duration']) {
    if (!c[field] || !String(c[field]).trim()) issues.push(c.id + ' missing ' + field);
  }
  for (const arr of ['materials', 'tools', 'steps', 'safety', 'modules']) {
    if (!Array.isArray(c[arr]) || c[arr].length === 0) issues.push(c.id + ' empty ' + arr);
  }
}
console.log(JSON.stringify({
  modules: mods.length,
  courses: courses.length,
  byStage,
  quizCount: safety.quiz.length,
  bannedCount: safety.bannedMaterials.length,
  issues
}));
"""
    res = subprocess.run(["node", "-e", node_script, ROOT], capture_output=True, text=True, check=True)
    report = json.loads(res.stdout.strip())
    assert_true(report["modules"] == 4, f"Exactly 4 modules found (got {report['modules']})")
    assert_true(report["courses"] == 40, f"Exactly 40 courses found (got {report['courses']})")
    for stage in ("low", "mid", "high", "teacher"):
        assert_true(report["byStage"].get(stage) == 10, f"Stage '{stage}' has exactly 10 courses")
    assert_true(report["quizCount"] == 5, "Safety quiz has 5 questions")
    assert_true(len(report["issues"]) == 0, f"Zero course schema issues ({report['issues']})")

    # Check app.js syntax
    subprocess.run(["node", "--check", os.path.join(ROOT, "app.js")], check=True)
    print("PASS: app.js syntax check passed")

    # Verify static #id references in index.html & app.js
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        html = f.read()
    with open(os.path.join(ROOT, "app.js"), encoding="utf-8") as f:
        js = f.read()

    html_ids = set(re.findall(r'id="([^"]+)"', html))
    # Only check top-level static ids referenced at boot/event wiring (skip dynamic ones created inside innerHTML)
    dynamic_ids = {"resetFiltersBtn", "nextQuizBtn", "restartQuizBtn", "doneQuizBtn", "quizFeedback", "overlayBackdrop"}
    referenced_ids = set(re.findall(r"\$\('#([^']+)'\)", js))
    missing = [i for i in sorted(referenced_ids) if i not in html_ids and i not in dynamic_ids]
    assert_true(len(missing) == 0, f"All static DOM IDs referenced in app.js exist in index.html (missing={missing})")

    print("ALL VERIFICATION CHECKS PASSED.")

if __name__ == "__main__":
    main()
