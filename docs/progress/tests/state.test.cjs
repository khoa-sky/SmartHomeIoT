const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const stateSandbox = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../state.js'), 'utf8'), stateSandbox);
const state = stateSandbox.module.exports;
function loadData() {
  const sandbox = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../data.js'), 'utf8'), sandbox);
  return JSON.parse(JSON.stringify(sandbox.PROGRESS_DATA));
}
test('source IDs, required fields, evidence and day dependencies are valid', () => {
  assert.equal(state.validate(loadData()), true);
});
test('same task in repeated lists is counted only once', () => {
  const task = loadData().tasks[0];
  assert.equal(state.count([task, task, task], {}).total, 1);
});
test('days refer to the canonical task and duplicate IDs do not inflate counts', () => {
  const data = loadData();
  const day = { taskIds: [data.tasks[0].id, data.tasks[0].id] };
  assert.equal(state.tasksForDay(data.tasks, day).length, 1);
  assert.equal(state.tasksForDay(data.tasks, day)[0], data.tasks[0]);
});
test('personal tick persists with same revision but never changes official completion', () => {
  const task = loadData().tasks.find(t => t.status === 'blocked');
  const saved = JSON.parse(JSON.stringify({ version: 1, overrides: { [task.id]: { revision: task.revision, checked: true } } }));
  const overrides = state.reconcile([task], saved);
  assert.equal(state.checked(task, overrides), true);
  assert.equal(state.count([task], overrides).official, 0);
  assert.equal(task.status, 'blocked');
});
test('revision change discards old checked override and applies new unchecked source', () => {
  const task = loadData().tasks.find(t => t.status === 'blocked');
  const saved = { version: 1, overrides: { [task.id]: { revision: task.revision, checked: true } } };
  task.revision++;
  assert.equal(Object.keys(state.reconcile([task], saved)).length, 0);
  assert.equal(state.checked(task, state.reconcile([task], saved)), false);
});
test('revision change also drops unchecked override when source becomes complete', () => {
  const task = loadData().tasks.find(t => t.status === 'blocked');
  const saved = { version: 1, overrides: { [task.id]: { revision: task.revision, checked: false } } };
  task.revision++;
  task.status = 'done';
  assert.equal(state.checked(task, state.reconcile([task], saved)), true);
});
test('reset restores checked and unchecked source defaults', () => {
  const tasks = loadData().tasks;
  const overrides = {};
  for (const task of tasks) assert.equal(state.checked(task, overrides), task.status === 'done');
});
test('malformed, obsolete and removed overrides are ignored', () => {
  const task = loadData().tasks[0];
  assert.equal(Object.keys(state.reconcile([task], { version: 99, overrides: {} })).length, 0);
  assert.equal(Object.keys(state.reconcile([task], { version: 1, overrides: { removed: { revision: 1, checked: true }, [task.id]: { revision: task.revision, checked: 'true' } } })).length, 0);
});
test('duplicate official IDs and unverified test milestones are rejected', () => {
  const data = loadData();
  data.tasks.push(data.tasks[0]);
  assert.throws(() => state.validate(data), /ID trùng/);
  data.tasks.pop();
  data.tasks[0].testLevel = 'reported';
  data.tasks[0].milestones.testedBranch = true;
  assert.throws(() => state.validate(data), /chưa có bằng chứng độc lập/);
});
test('historical journal snapshots do not depend on current state or personal ticks', () => {
  const data = loadData();
  const journal = JSON.stringify(data.journal);
  data.tasks[0].status = 'todo';
  state.count(data.tasks, { [data.tasks[0].id]: { revision: data.tasks[0].revision, checked: false } });
  assert.equal(JSON.stringify(data.journal), journal);
});
