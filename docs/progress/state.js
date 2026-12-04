(function (root) {
  'use strict';
  const KEY = 'smarthome-progress.personal.v1';
  function uniqueTasks(tasks) {
    const map = new Map();
    for (const task of tasks) if (!map.has(task.id)) map.set(task.id, task);
    return [...map.values()];
  }
  function reconcile(tasks, saved) {
    const result = {};
    if (!saved || saved.version !== 1 || !saved.overrides) return result;
    for (const task of uniqueTasks(tasks)) {
      const entry = saved.overrides[task.id];
      if (entry && entry.revision === task.revision && typeof entry.checked === 'boolean') result[task.id] = { revision: task.revision, checked: entry.checked };
    }
    return result;
  }
  function checked(task, overrides) {
    const entry = overrides[task.id];
    return entry && entry.revision === task.revision ? entry.checked : task.status === 'done';
  }
  function count(tasks, overrides) {
    const items = uniqueTasks(tasks);
    return { total: items.length, official: items.filter(t => t.status === 'done').length, personal: items.filter(t => checked(t, overrides)).length, blocked: items.filter(t => t.status === 'blocked').length, integrated: items.filter(t => t.milestones.integrated).length, accepted: items.filter(t => t.milestones.accepted).length };
  }
  function tasksForDay(tasks, day) {
    const ids = new Set(day.taskIds);
    return uniqueTasks(tasks).filter(task => ids.has(task.id));
  }
  function validate(data) {
    const ids = new Set();
    for (const task of data.tasks) {
      if (ids.has(task.id)) throw new Error('ID trùng: ' + task.id);
      ids.add(task.id);
      for (const field of ['id', 'title', 'criteria', 'owner', 'priority', 'status', 'scope', 'updated', 'revision', 'testResult', 'limits']) if (!task[field]) throw new Error(task.id + ' thiếu ' + field);
      if (!['todo', 'doing', 'blocked', 'done'].includes(task.status)) throw new Error('Trạng thái không hợp lệ: ' + task.id);
      if (!task.evidence.length && (task.status === 'done' || Object.values(task.milestones).some(Boolean))) throw new Error('Thiếu minh chứng: ' + task.id);
      if ((task.milestones.testedBranch || task.milestones.accepted) && task.testLevel !== 'verified') throw new Error('Mốc kiểm thử chưa có bằng chứng độc lập: ' + task.id);
    }
    for (const day of data.days) for (const id of day.taskIds) if (!ids.has(id)) throw new Error('ID ngày không tồn tại: ' + id);
    for (const task of data.tasks) for (const id of task.dependencies) if (!ids.has(id)) throw new Error('Phụ thuộc không tồn tại: ' + id);
    return true;
  }
  const api = { KEY, uniqueTasks, reconcile, checked, count, tasksForDay, validate };
  root.ProgressState = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
