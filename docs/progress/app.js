(function () {
  'use strict';
  const data = window.PROGRESS_DATA;
  const state = window.ProgressState;
  const labels = { todo: 'Chưa làm', doing: 'Đang làm', blocked: 'Đang vướng', done: 'Hoàn thành' };
  const testLabels = { 'not-run': 'Chưa chạy test', static: 'Đã rà soát tĩnh', reported: 'Mới báo cáo miệng', verified: 'Đã có log xác minh' };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const el = id => document.getElementById(id);
  const formatDate = value => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));

  let overrides = {};
  let storageAvailable = true;
  let saved = null;

  try { saved = JSON.parse(localStorage.getItem(state.KEY) || 'null'); }
  catch { storageAvailable = false; }

  try { state.validate(data); }
  catch (error) { el('snapshot-note').textContent = 'Dữ liệu tiến độ lỗi: ' + error.message; return; }

  overrides = state.reconcile(data.tasks, saved);

  function persist() {
    try {
      localStorage.setItem(state.KEY, JSON.stringify({ version: 1, overrides }));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    el('storage-status').textContent = storageAvailable
      ? 'Trạng thái lưu: Ô tick riêng đang được lưu trên trình duyệt này.'
      : 'Trình duyệt đang chặn localStorage: ô tick chỉ giữ tạm trong phiên mở hiện tại.';
  }
  persist();

  const links = evidence => evidence.length
    ? evidence.map(item => `<a href="${escape(item.href)}">${escape(item.label)}</a>`).join(' · ')
    : 'Chưa có tệp đính kèm';

  function stepBadge(task, key, label) {
    const ok = task.milestones[key];
    return `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '○'} ${label}</span>`;
  }

  function renderTask(task, list) {
    const isChecked = state.checked(task, overrides);
    const local = Object.prototype.hasOwnProperty.call(overrides, task.id);
    const checkboxId = `${list}-${task.id}`;
    return `<article class="task" id="${escape(list)}-${escape(task.id)}-row" data-task-row="${escape(task.id)}">
      <div class="task-main">
        <label class="check-wrap" for="${escape(checkboxId)}" title="Đánh dấu ghi nhớ cá nhân trên trình duyệt này">
          <input id="${escape(checkboxId)}" type="checkbox" data-task-id="${escape(task.id)}" aria-label="Đánh dấu ${escape(task.id)}" ${isChecked ? 'checked' : ''}>
        </label>
        <div class="task-body">
          <div class="task-header">
            <h3 class="task-title">${escape(task.title)}</h3>
            <span class="status ${task.status}">${labels[task.status]}</span>
          </div>
          <div class="task-sub">
            <span class="task-code">${escape(task.id)}</span>
            <span>·</span>
            <span>${escape(task.owner)}</span>
            <span>·</span>
            <span>${escape(task.priority)}</span>
            <span>·</span>
            <span class="steps" aria-label="4 mốc tiến độ">
              ${stepBadge(task, 'code', 'Code')}
              ${stepBadge(task, 'testedBranch', 'Test')}
              ${stepBadge(task, 'integrated', 'Master')}
              ${stepBadge(task, 'accepted', 'Nghiệm thu')}
            </span>
            <span class="personal-pill" data-personal-badge="${escape(task.id)}" ${local ? '' : 'hidden'}>Đã tick riêng</span>
          </div>
          <details>
            <summary>Chi tiết &amp; minh chứng</summary>
            <dl>
              <dt>Tiêu chí xong</dt><dd>${escape(task.criteria)}</dd>
              <dt>Hiện trạng</dt><dd>${escape(task.scope)} — ${escape(task.branch)}</dd>
              <dt>Kiểm thử</dt><dd>${escape(task.testResult)} <span class="muted">(${escape(testLabels[task.testLevel] || task.testLevel)})</span></dd>
              <dt>Vướng / Lưu ý</dt><dd>${escape(task.limits)}</dd>
              <dt>Tài liệu / Log</dt><dd>${links(task.evidence)}</dd>
              ${task.dependencies.length ? `<dt>Cần xong trước</dt><dd>${task.dependencies.map(escape).join(', ')}</dd>` : ''}
              <dt>Cập nhật</dt><dd>${escape(task.updated)} · rev ${task.revision}</dd>
            </dl>
          </details>
        </div>
      </div>
    </article>`;
  }

  const params = new URLSearchParams(location.search);
  const tabNames = ['project', 'daily', 'journal'];
  let activeTab = tabNames.includes(params.get('tab')) ? params.get('tab') : 'project';

  el('day-select').innerHTML = [...data.days].reverse()
    .map(day => `<option value="${escape(day.date)}">${escape(day.date)} — ${escape(day.title)}</option>`).join('');
  el('day-select').value = data.days.some(day => day.date === params.get('day')) ? params.get('day') : data.today;
  el('search').value = params.get('q') || '';
  el('status-filter').value = ['todo', 'doing', 'blocked', 'done'].includes(params.get('status')) ? params.get('status') : 'all';

  function selectedDay() {
    return data.days.find(day => day.date === el('day-select').value) || data.days[data.days.length - 1];
  }

  function updateCounters() {
    const p = state.count(data.tasks, overrides);
    const d = state.count(state.tasksForDay(data.tasks, selectedDay()), overrides);
    const overrideCount = Object.keys(overrides).length;

    el('project-summary').innerHTML = `
      <div class="kpi ok"><strong>${p.official}/${p.total}</strong><span>Việc đã hoàn thành</span></div>
      <div class="kpi warn"><strong>${p.blocked}</strong><span>Việc đang vướng</span></div>
      <div class="kpi"><strong>${p.integrated}/${p.total}</strong><span>Đã gộp vào master</span></div>
      <div class="kpi"><strong>${p.accepted}/${p.total}</strong><span>Đã nghiệm thu thật</span></div>`;

    el('daily-summary').innerHTML = `
      <span>Hoàn thành trong ngày: <strong>${d.official}/${d.total}</strong></span>
      <span>Ô đang tick: <strong>${d.personal}/${d.total}</strong></span>
      <span>Đang vướng: <strong>${d.blocked}</strong></span>`;

    el('personal-counter').textContent = overrideCount
      ? `Đang đánh dấu riêng ${overrideCount} việc (${p.personal}/${p.total} ô được tick)`
      : `Ô tick đang khớp nguồn (${p.personal}/${p.total})`;

    el('tab-project').textContent = `Toàn bộ công việc (${p.total})`;
    el('tab-daily').textContent = `Theo ngày (${d.total})`;
    el('tab-journal').textContent = `Nhật ký (${data.journal.length})`;
  }

  function setTab(name, focusBtn = false) {
    activeTab = tabNames.includes(name) ? name : 'project';
    for (const tab of tabNames) {
      const btn = el('tab-' + tab);
      const panel = el('panel-' + tab);
      const selected = tab === activeTab;
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected && focusBtn) btn.focus();
    }
    updateUrl();
  }

  function updateUrl() {
    const query = new URLSearchParams();
    if (activeTab !== 'project') query.set('tab', activeTab);
    if (el('day-select').value !== data.today) query.set('day', el('day-select').value);
    if (el('search').value.trim()) query.set('q', el('search').value.trim());
    if (el('status-filter').value !== 'all') query.set('status', el('status-filter').value);
    try { history.replaceState(null, '', location.pathname + (query.size ? '?' + query : '') + location.hash); }
    catch { /* file:// có thể giới hạn replaceState */ }
  }

  function renderDay() {
    const day = selectedDay();
    el('day-note').textContent = day.note;
    el('daily-tasks').innerHTML = state.tasksForDay(data.tasks, day).map(task => renderTask(task, 'day')).join('');
    updateCounters();
  }

  function renderProject() {
    const query = el('search').value.trim().toLocaleLowerCase('vi');
    const status = el('status-filter').value;
    const tasks = state.uniqueTasks(data.tasks).filter(task =>
      (status === 'all' || task.status === status) &&
      `${task.id} ${task.title} ${task.owner}`.toLocaleLowerCase('vi').includes(query)
    );
    el('project-tasks').innerHTML = tasks.map(task => renderTask(task, 'project')).join('')
      || '<p class="empty">Không tìm thấy công việc phù hợp.</p>';
  }

  function syncCheckboxes() {
    for (const checkbox of document.querySelectorAll('input[data-task-id]')) {
      const task = data.tasks.find(item => item.id === checkbox.dataset.taskId);
      checkbox.checked = state.checked(task, overrides);
    }
    for (const badge of document.querySelectorAll('[data-personal-badge]')) {
      badge.hidden = !Object.prototype.hasOwnProperty.call(overrides, badge.dataset.personalBadge);
    }
    updateCounters();
  }

  document.addEventListener('change', event => {
    if (!event.target.matches('input[data-task-id]')) return;
    const task = data.tasks.find(item => item.id === event.target.dataset.taskId);
    const defaultChecked = task.status === 'done';
    if (event.target.checked === defaultChecked) delete overrides[task.id];
    else overrides[task.id] = { revision: task.revision, checked: event.target.checked };
    persist();
    syncCheckboxes();
  });

  document.querySelector('.tablist').addEventListener('click', event => {
    const btn = event.target.closest('button[data-tab]');
    if (btn) setTab(btn.dataset.tab);
  });

  document.querySelector('.tablist').addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = tabNames.indexOf(activeTab);
    const next = (index + (event.key === 'ArrowRight' ? 1 : tabNames.length - 1)) % tabNames.length;
    setTab(tabNames[next], true);
  });

  el('day-select').addEventListener('change', () => { renderDay(); updateUrl(); });
  el('search').addEventListener('input', () => { renderProject(); updateUrl(); });
  el('status-filter').addEventListener('change', () => { renderProject(); updateUrl(); });

  el('reset').addEventListener('click', () => {
    if (!Object.keys(overrides).length) return;
    if (!window.confirm('Đưa toàn bộ ô tick về trạng thái gốc của nhóm?')) return;
    overrides = {};
    persist();
    syncCheckboxes();
  });

  window.addEventListener('storage', event => {
    if (event.key !== state.KEY && event.key !== null) return;
    try {
      overrides = state.reconcile(data.tasks, JSON.parse(localStorage.getItem(state.KEY) || 'null'));
      syncCheckboxes();
    } catch { /* giữ phiên hiện tại */ }
  });

  el('updated').textContent = 'Cập nhật ' + formatDate(data.updatedAt);
  el('snapshot-note').textContent = data.note;
  el('system-status').innerHTML = data.components.map(c =>
    `<tr><th scope="row">${escape(c.name)}</th><td>${escape(c.code)}</td><td>${escape(c.tests)}</td><td>${escape(c.integrated)}</td><td>${escape(c.accepted)}</td></tr>`
  ).join('');
  el('blocker-list').innerHTML = data.blockers.map(b =>
    `<article class="blocker"><div class="blocker-head"><span class="blocker-tag">${escape(b.priority)}</span><h3>${escape(b.title)}</h3></div><p>${escape(b.detail)}</p><p class="muted">Phụ trách: ${escape(b.owner)} · Việc liên quan: ${b.tasks.map(escape).join(', ')}</p></article>`
  ).join('');
  el('next-actions').innerHTML = data.nextActions.map(item => `<li>${escape(item)}</li>`).join('');
  el('journal-list').innerHTML = [...data.journal].reverse().map(entry =>
    `<article class="journal-entry"><time datetime="${escape(entry.at)}">${formatDate(entry.at)}</time><h3>${escape(entry.title)}</h3><p>${escape(entry.result)}</p><p class="muted"><strong>Ghi nhận lúc đó:</strong> ${escape(entry.snapshot)} · (${entry.taskIds.map(escape).join(', ')}) · ${links(entry.evidence)}</p></article>`
  ).join('');

  renderDay();
  renderProject();
  setTab(activeTab);

  window.ProgressView = {
    getCounts: () => ({
      project: state.count(data.tasks, overrides),
      day: state.count(state.tasksForDay(data.tasks, selectedDay()), overrides)
    })
  };
})();
