(() => {
  'use strict';

  const STORAGE_KEY = 'taskflow_tasks_v1';
  const THEME_KEY = 'taskflow_theme';
  const INIT_KEY = 'taskflow_initialized_v1';

  const CATEGORIES = [
    { id: 'personal', label: 'Personal', color: '#6366f1' },
    { id: 'work', label: 'Work', color: '#0ea5e9' },
    { id: 'study', label: 'Study', color: '#8b5cf6' },
    { id: 'health', label: 'Health', color: '#10b981' },
    { id: 'shopping', label: 'Shopping', color: '#f59e0b' },
  ];

  const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };
  const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };

  const VIEW_META = {
    all: { title: 'All Tasks', subtitle: 'Everything on your radar in one calm workspace.' },
    today: { title: 'Today', subtitle: 'Focus on what is due today and overdue.' },
    upcoming: { title: 'Upcoming', subtitle: 'Plan ahead for tasks scheduled after today.' },
    priority: { title: 'High Priority', subtitle: 'Tackle the highest-impact work first.' },
    completed: { title: 'Completed', subtitle: 'Celebrate finished work or clear out old items.' },
  };

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `t_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
  }

  function createStarterTasks() {
    const now = Date.now();
    return [
      {
        id: createId(),
        title: 'Deploy Taskflow to Vercel',
        notes: 'Connect the GitHub repository mahimapal-05/todo and verify the live URL.',
        priority: 'high',
        category: 'work',
        dueDate: todayISO(0),
        completed: false,
        createdAt: now - 3000,
        order: 0,
        subtasks: [
          { id: createId(), title: 'Push code to GitHub', done: false },
          { id: createId(), title: 'Import repo in Vercel', done: false },
        ],
      },
      {
        id: createId(),
        title: 'Plan priorities for the week',
        notes: 'Pick three meaningful goals and block focused time on the calendar.',
        priority: 'medium',
        category: 'personal',
        dueDate: todayISO(1),
        completed: false,
        createdAt: now - 2000,
        order: 1,
        subtasks: [],
      },
      {
        id: createId(),
        title: '30-minute walk or stretch',
        notes: 'Step away from the screen and reset energy.',
        priority: 'low',
        category: 'health',
        dueDate: todayISO(0),
        completed: false,
        createdAt: now - 1000,
        order: 2,
        subtasks: [],
      },
    ];
  }

  function normalizeTask(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;
    const priority = ['low', 'medium', 'high'].includes(raw.priority) ? raw.priority : 'medium';
    const category = CATEGORIES.some((c) => c.id === raw.category) ? raw.category : 'personal';
    const dueDate = typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate)
      ? raw.dueDate
      : '';
    const subtasks = Array.isArray(raw.subtasks)
      ? raw.subtasks
          .filter((s) => s && typeof s.title === 'string' && s.title.trim())
          .map((s) => ({
            id: typeof s.id === 'string' && s.id ? s.id : createId(),
            title: s.title.trim().slice(0, 120),
            done: Boolean(s.done),
          }))
      : [];

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : createId(),
      title: title.slice(0, 160),
      notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 600) : '',
      priority,
      category,
      dueDate,
      completed: Boolean(raw.completed),
      createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
      order: typeof raw.order === 'number' ? raw.order : index,
      subtasks,
    };
  }

  function loadTasks() {
    try {
      const initialized = localStorage.getItem(INIT_KEY);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!initialized && !raw) {
        const starters = createStarterTasks();
        localStorage.setItem(INIT_KEY, '1');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(starters));
        return starters;
      }
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeTask).filter(Boolean);
    } catch {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(INIT_KEY, '1');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    } catch {
      showToast('Could not save changes to browser storage.');
    }
  }

  // Application state
  const state = {
    tasks: loadTasks(),
    activeView: 'all', // 'all' | 'today' | 'upcoming' | 'priority' | 'completed' | 'cat:<id>'
    search: '',
    sort: 'manual',
    editingId: null,
    editingSubtasks: [],
    draggedId: null,
    undoSnapshot: null,
    toastTimer: null,
  };

  // DOM references
  const el = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    menuBtn: document.getElementById('menuBtn'),
    sidebarClose: document.getElementById('sidebarClose'),
    categoryNav: document.getElementById('categoryNav'),
    progressPercent: document.getElementById('progressPercent'),
    progressFill: document.getElementById('progressFill'),
    progressBar: document.getElementById('progressBar'),
    progressMeta: document.getElementById('progressMeta'),
    exportBtn: document.getElementById('exportBtn'),
    importInput: document.getElementById('importInput'),
    viewTitle: document.getElementById('viewTitle'),
    viewSubtitle: document.getElementById('viewSubtitle'),
    searchInput: document.getElementById('searchInput'),
    sortSelect: document.getElementById('sortSelect'),
    themeToggle: document.getElementById('themeToggle'),
    statActive: document.getElementById('statActive'),
    statToday: document.getElementById('statToday'),
    statOverduePill: document.getElementById('statOverduePill'),
    statOverdue: document.getElementById('statOverdue'),
    clearCompletedBtn: document.getElementById('clearCompletedBtn'),
    addTaskForm: document.getElementById('addTaskForm'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    detailsToggle: document.getElementById('detailsToggle'),
    composerDetails: document.getElementById('composerDetails'),
    taskNotesInput: document.getElementById('taskNotesInput'),
    taskPriorityInput: document.getElementById('taskPriorityInput'),
    taskCategoryInput: document.getElementById('taskCategoryInput'),
    taskDueInput: document.getElementById('taskDueInput'),
    dragHint: document.getElementById('dragHint'),
    taskList: document.getElementById('taskList'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyMessage: document.getElementById('emptyMessage'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    editModal: document.getElementById('editModal'),
    editModalClose: document.getElementById('editModalClose'),
    editTaskForm: document.getElementById('editTaskForm'),
    editTitleInput: document.getElementById('editTitleInput'),
    editNotesInput: document.getElementById('editNotesInput'),
    editPriorityInput: document.getElementById('editPriorityInput'),
    editCategoryInput: document.getElementById('editCategoryInput'),
    editDueInput: document.getElementById('editDueInput'),
    editSubtaskList: document.getElementById('editSubtaskList'),
    editSubtaskInput: document.getElementById('editSubtaskInput'),
    addSubtaskBtn: document.getElementById('addSubtaskBtn'),
    modalDeleteBtn: document.getElementById('modalDeleteBtn'),
    editCancelBtn: document.getElementById('editCancelBtn'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage'),
    toastAction: document.getElementById('toastAction'),
  };

  function formatDueDate(iso) {
    if (!iso) return null;
    const today = todayISO(0);
    const tomorrow = todayISO(1);
    const yesterday = todayISO(-1);
    if (iso === today) return { label: 'Today', status: 'is-today' };
    if (iso === tomorrow) return { label: 'Tomorrow', status: '' };
    if (iso === yesterday) return { label: 'Yesterday', status: 'is-overdue' };
    const [y, m, d] = iso.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const currentYear = new Date().getFullYear();
    const label = dateObj.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      ...(y !== currentYear ? { year: 'numeric' } : {}),
    });
    return { label, status: iso < today ? 'is-overdue' : '' };
  }

  function svgEl(pathNodes, viewBox = '0 0 24 24', strokeWidth = '2') {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', strokeWidth);
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const [tag, attrs] of pathNodes) {
      const node = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, v);
      }
      svg.appendChild(node);
    }
    return svg;
  }

  function isInActiveView(task) {
    const today = todayISO(0);
    if (state.activeView === 'completed') return task.completed;
    if (state.activeView === 'all') return true;
    if (state.activeView === 'today') {
      return !task.completed && task.dueDate !== '' && task.dueDate <= today;
    }
    if (state.activeView === 'upcoming') {
      return !task.completed && task.dueDate !== '' && task.dueDate > today;
    }
    if (state.activeView === 'priority') {
      return !task.completed && task.priority === 'high';
    }
    if (state.activeView.startsWith('cat:')) {
      return task.category === state.activeView.slice(4);
    }
    return true;
  }

  function getFilteredTasks() {
    const query = state.search.trim().toLowerCase();
    const list = state.tasks.filter((task) => {
      if (!isInActiveView(task)) return false;
      if (!query) return true;
      const catLabel = getCategory(task.category).label.toLowerCase();
      return (
        task.title.toLowerCase().includes(query) ||
        task.notes.toLowerCase().includes(query) ||
        catLabel.includes(query) ||
        task.subtasks.some((s) => s.title.toLowerCase().includes(query))
      );
    });

    list.sort((a, b) => {
      if (state.activeView !== 'completed' && a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      if (state.sort === 'due') {
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return a.order - b.order;
      }
      if (state.sort === 'priority') {
        const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (diff !== 0) return diff;
        return a.order - b.order;
      }
      if (state.sort === 'newest') {
        return b.createdAt - a.createdAt;
      }
      return a.order - b.order;
    });

    return list;
  }

  function renderCategoryNav() {
    el.categoryNav.textContent = '';
    for (const cat of CATEGORIES) {
      const count = state.tasks.filter((t) => !t.completed && t.category === cat.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-item' + (state.activeView === `cat:${cat.id}` ? ' is-active' : '');
      btn.dataset.view = `cat:${cat.id}`;

      const dot = document.createElement('span');
      dot.className = 'cat-dot';
      dot.style.background = cat.color;
      dot.setAttribute('aria-hidden', 'true');

      const title = document.createElement('span');
      title.className = 'nav-title';
      title.textContent = cat.label;

      const badge = document.createElement('span');
      badge.className = 'nav-count';
      badge.textContent = String(count);

      btn.append(dot, title, badge);
      btn.addEventListener('click', () => setActiveView(`cat:${cat.id}`));
      el.categoryNav.appendChild(btn);
    }
  }

  function updateCountsAndStats() {
    const today = todayISO(0);
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const dueToday = state.tasks.filter((t) => !t.completed && t.dueDate === today).length;
    const overdue = state.tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;
    const upcoming = state.tasks.filter((t) => !t.completed && t.dueDate && t.dueDate > today).length;
    const highPriority = state.tasks.filter((t) => !t.completed && t.priority === 'high').length;

    const counts = {
      all: active,
      today: dueToday + overdue,
      upcoming,
      priority: highPriority,
      completed,
    };

    document.querySelectorAll('[data-count]').forEach((node) => {
      const key = node.getAttribute('data-count');
      if (key in counts) node.textContent = String(counts[key]);
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    el.progressPercent.textContent = `${pct}%`;
    el.progressFill.style.width = `${pct}%`;
    el.progressBar.setAttribute('aria-valuenow', String(pct));
    el.progressMeta.textContent = `${completed} of ${total} task${total === 1 ? '' : 's'} completed`;

    el.statActive.textContent = `${active} active`;
    el.statToday.textContent = `${dueToday} due today`;
    el.statOverdue.textContent = `${overdue} overdue`;
    el.statOverduePill.hidden = overdue === 0;
    el.clearCompletedBtn.hidden = completed === 0;

    renderCategoryNav();
  }

  function updateHeader() {
    if (state.activeView.startsWith('cat:')) {
      const cat = getCategory(state.activeView.slice(4));
      el.viewTitle.textContent = cat.label;
      el.viewSubtitle.textContent = `Tasks tagged under ${cat.label}.`;
    } else {
      const meta = VIEW_META[state.activeView] || VIEW_META.all;
      el.viewTitle.textContent = meta.title;
      el.viewSubtitle.textContent = meta.subtitle;
    }

    document.querySelectorAll('.sidebar .nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === state.activeView);
    });
  }

  function buildTaskCard(task, canDrag) {
    const li = document.createElement('li');
    li.className = 'task-card' + (task.completed ? ' is-completed' : '');
    li.dataset.id = task.id;

    // Drag handle
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'drag-handle' + (canDrag ? '' : ' is-disabled');
    handle.title = 'Drag to reorder';
    handle.setAttribute('aria-label', `Reorder ${task.title}`);
    handle.appendChild(
      svgEl([
        ['circle', { cx: '9', cy: '6', r: '1.3', fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: '15', cy: '6', r: '1.3', fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: '9', cy: '12', r: '1.3', fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: '15', cy: '12', r: '1.3', fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: '9', cy: '18', r: '1.3', fill: 'currentColor', stroke: 'none' }],
        ['circle', { cx: '15', cy: '18', r: '1.3', fill: 'currentColor', stroke: 'none' }],
      ])
    );

    if (canDrag) {
      li.draggable = true;
      li.addEventListener('dragstart', (e) => {
        state.draggedId = task.id;
        li.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', task.id);
        }
      });
      li.addEventListener('dragend', () => {
        state.draggedId = null;
        li.classList.remove('is-dragging');
        document.querySelectorAll('.task-card.is-drag-over').forEach((n) => n.classList.remove('is-drag-over'));
      });
      li.addEventListener('dragover', (e) => {
        if (!state.draggedId || state.draggedId === task.id) return;
        e.preventDefault();
        li.classList.add('is-drag-over');
      });
      li.addEventListener('dragleave', () => {
        li.classList.remove('is-drag-over');
      });
      li.addEventListener('drop', (e) => {
        e.preventDefault();
        li.classList.remove('is-drag-over');
        if (!state.draggedId || state.draggedId === task.id) return;
        reorderTasks(state.draggedId, task.id);
      });
    }

    // Complete toggle
    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'task-check';
    check.dataset.priority = task.priority;
    check.setAttribute('aria-label', task.completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`);
    check.setAttribute('aria-pressed', String(task.completed));
    check.appendChild(svgEl([['polyline', { points: '20 6 9 17 4 12' }]], '0 0 24 24', '3'));
    check.addEventListener('click', () => toggleTask(task.id));

    // Content
    const content = document.createElement('div');
    content.className = 'task-content';

    const title = document.createElement('p');
    title.className = 'task-title';
    title.textContent = task.title;
    title.title = 'Double-click to edit';
    title.addEventListener('dblclick', () => openEditModal(task.id));
    content.appendChild(title);

    if (task.notes) {
      const notes = document.createElement('p');
      notes.className = 'task-notes';
      notes.textContent = task.notes;
      content.appendChild(notes);
    }

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const pBadge = document.createElement('span');
    pBadge.className = `badge badge-priority-${task.priority}`;
    pBadge.textContent = PRIORITY_LABEL[task.priority];
    meta.appendChild(pBadge);

    const cat = getCategory(task.category);
    const cBadge = document.createElement('span');
    cBadge.className = 'badge badge-category';
    const cDot = document.createElement('span');
    cDot.className = 'tiny-dot';
    cDot.style.background = cat.color;
    cBadge.append(cDot, document.createTextNode(cat.label));
    meta.appendChild(cBadge);

    const dueInfo = formatDueDate(task.dueDate);
    if (dueInfo) {
      const dBadge = document.createElement('span');
      dBadge.className = `badge badge-due ${task.completed ? '' : dueInfo.status}`.trim();
      dBadge.textContent = dueInfo.label;
      meta.appendChild(dBadge);
    }

    if (task.subtasks.length > 0) {
      const doneCount = task.subtasks.filter((s) => s.done).length;
      const sBadge = document.createElement('span');
      sBadge.className = 'badge badge-subtasks';
      sBadge.textContent = `${doneCount}/${task.subtasks.length} subtasks`;
      meta.appendChild(sBadge);
    }

    content.appendChild(meta);

    if (task.subtasks.length > 0 && !task.completed) {
      const subWrap = document.createElement('div');
      subWrap.className = 'subtasks-preview';
      for (const sub of task.subtasks) {
        const row = document.createElement('label');
        row.className = 'subtask-row' + (sub.done ? ' is-done' : '');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = sub.done;
        cb.addEventListener('change', () => toggleSubtask(task.id, sub.id));
        const span = document.createElement('span');
        span.textContent = sub.title;
        row.append(cb, span);
        subWrap.appendChild(row);
      }
      content.appendChild(subWrap);
    }

    // Actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'row-btn';
    editBtn.title = 'Edit task';
    editBtn.setAttribute('aria-label', `Edit "${task.title}"`);
    editBtn.appendChild(
      svgEl([
        ['path', { d: 'M12 20h9' }],
        ['path', { d: 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z' }],
      ])
    );
    editBtn.addEventListener('click', () => openEditModal(task.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-btn is-delete';
    delBtn.title = 'Delete task';
    delBtn.setAttribute('aria-label', `Delete "${task.title}"`);
    delBtn.appendChild(
      svgEl([
        ['polyline', { points: '3 6 5 6 21 6' }],
        ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
        ['path', { d: 'M10 11v6M14 11v6' }],
        ['path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }],
      ])
    );
    delBtn.addEventListener('click', () => deleteTask(task.id));

    actions.append(editBtn, delBtn);

    li.append(handle, check, content, actions);
    return li;
  }

  function render() {
    updateHeader();
    updateCountsAndStats();

    const tasks = getFilteredTasks();
    const canDrag = state.sort === 'manual' && !state.search.trim() && tasks.length > 1;
    el.dragHint.hidden = !canDrag;

    el.taskList.textContent = '';
    for (const task of tasks) {
      el.taskList.appendChild(buildTaskCard(task, canDrag));
    }

    const isEmpty = tasks.length === 0;
    el.emptyState.hidden = !isEmpty;
    if (isEmpty) {
      const hasSearch = Boolean(state.search.trim());
      if (hasSearch) {
        el.emptyTitle.textContent = 'No matching tasks';
        el.emptyMessage.textContent = `Nothing matched "${state.search.trim()}". Try another keyword.`;
        el.resetFiltersBtn.hidden = false;
      } else if (state.activeView === 'completed') {
        el.emptyTitle.textContent = 'No completed tasks yet';
        el.emptyMessage.textContent = 'Check off a task to see it appear here.';
        el.resetFiltersBtn.hidden = true;
      } else {
        el.emptyTitle.textContent = "You're all caught up";
        el.emptyMessage.textContent = 'Add a task above to start planning your day.';
        el.resetFiltersBtn.hidden = state.activeView === 'all';
      }
    }
  }

  // Mutations
  function setActiveView(view) {
    state.activeView = view;
    closeSidebar();
    render();
  }

  function addTask(e) {
    e.preventDefault();
    const title = el.taskTitleInput.value.trim();
    if (!title) return;

    const minOrder = state.tasks.reduce((min, t) => Math.min(min, t.order), 0);
    const defaultCategory = state.activeView.startsWith('cat:')
      ? state.activeView.slice(4)
      : el.taskCategoryInput.value;
    const defaultDue = !el.taskDueInput.value && state.activeView === 'today'
      ? todayISO(0)
      : el.taskDueInput.value;
    const defaultPriority = state.activeView === 'priority'
      ? 'high'
      : el.taskPriorityInput.value;

    const newTask = {
      id: createId(),
      title: title.slice(0, 160),
      notes: el.taskNotesInput.value.trim().slice(0, 600),
      priority: defaultPriority,
      category: defaultCategory,
      dueDate: defaultDue,
      completed: false,
      createdAt: Date.now(),
      order: minOrder - 1,
      subtasks: [],
    };

    state.tasks.unshift(newTask);
    saveTasks();
    render();

    el.taskTitleInput.value = '';
    el.taskNotesInput.value = '';
    el.taskDueInput.value = '';
    el.taskPriorityInput.value = 'medium';
    el.taskTitleInput.focus();
    showToast('Task added');
  }

  function toggleTask(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
  }

  function toggleSubtask(taskId, subtaskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const sub = task.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    sub.done = !sub.done;
    saveTasks();
    render();
  }

  function deleteTask(id) {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    state.undoSnapshot = state.tasks.map((t) => ({
      ...t,
      subtasks: t.subtasks.map((s) => ({ ...s })),
    }));
    const [removed] = state.tasks.splice(idx, 1);
    saveTasks();
    render();
    showToast(`Deleted "${removed.title}"`, () => {
      if (!state.undoSnapshot) return;
      state.tasks = state.undoSnapshot;
      state.undoSnapshot = null;
      saveTasks();
      render();
    });
  }

  function clearCompleted() {
    const count = state.tasks.filter((t) => t.completed).length;
    if (count === 0) return;
    state.undoSnapshot = state.tasks.map((t) => ({
      ...t,
      subtasks: t.subtasks.map((s) => ({ ...s })),
    }));
    state.tasks = state.tasks.filter((t) => !t.completed);
    saveTasks();
    render();
    showToast(`Cleared ${count} completed task${count === 1 ? '' : 's'}`, () => {
      if (!state.undoSnapshot) return;
      state.tasks = state.undoSnapshot;
      state.undoSnapshot = null;
      saveTasks();
      render();
    });
  }

  function reorderTasks(draggedId, targetId) {
    const visible = getFilteredTasks();
    const fromIdx = visible.findIndex((t) => t.id === draggedId);
    const toIdx = visible.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = visible.slice();
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const visibleIds = new Set(visible.map((t) => t.id));
    const hasUniqueSlots = new Set(visible.map((t) => t.order)).size === visible.length;
    if (hasUniqueSlots) {
      const sortedSlots = visible.map((t) => t.order).sort((a, b) => a - b);
      reordered.forEach((task, i) => {
        task.order = sortedSlots[i];
      });
    } else {
      const others = state.tasks
        .filter((t) => !visibleIds.has(t.id))
        .sort((a, b) => a.order - b.order);
      reordered.forEach((task, i) => {
        task.order = i;
      });
      others.forEach((task, i) => {
        task.order = reordered.length + i;
      });
    }

    saveTasks();
    render();
  }

  // Edit Modal
  function renderEditSubtasks() {
    el.editSubtaskList.textContent = '';
    for (const sub of state.editingSubtasks) {
      const li = document.createElement('li');
      li.className = 'subtask-editor-item' + (sub.done ? ' is-done' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = sub.done;
      cb.addEventListener('change', () => {
        sub.done = cb.checked;
        li.classList.toggle('is-done', sub.done);
      });

      const span = document.createElement('span');
      span.textContent = sub.title;

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'subtask-remove';
      rm.setAttribute('aria-label', `Remove subtask ${sub.title}`);
      rm.textContent = '×';
      rm.addEventListener('click', () => {
        state.editingSubtasks = state.editingSubtasks.filter((s) => s.id !== sub.id);
        renderEditSubtasks();
      });

      li.append(cb, span, rm);
      el.editSubtaskList.appendChild(li);
    }
  }

  function addEditSubtask() {
    const title = el.editSubtaskInput.value.trim();
    if (!title) return;
    state.editingSubtasks.push({ id: createId(), title: title.slice(0, 120), done: false });
    el.editSubtaskInput.value = '';
    renderEditSubtasks();
    el.editSubtaskInput.focus();
  }

  function openEditModal(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    state.editingId = id;
    state.editingSubtasks = task.subtasks.map((s) => ({ ...s }));
    el.editTitleInput.value = task.title;
    el.editNotesInput.value = task.notes;
    el.editPriorityInput.value = task.priority;
    el.editCategoryInput.value = task.category;
    el.editDueInput.value = task.dueDate;
    el.editSubtaskInput.value = '';
    renderEditSubtasks();
    el.editModal.hidden = false;
    el.editModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => el.editTitleInput.focus(), 20);
  }

  function closeEditModal() {
    state.editingId = null;
    state.editingSubtasks = [];
    el.editModal.hidden = true;
    el.editModal.setAttribute('aria-hidden', 'true');
  }

  function saveEditModal(e) {
    e.preventDefault();
    const task = state.tasks.find((t) => t.id === state.editingId);
    if (!task) return;
    const title = el.editTitleInput.value.trim();
    if (!title) return;

    task.title = title.slice(0, 160);
    task.notes = el.editNotesInput.value.trim().slice(0, 600);
    task.priority = el.editPriorityInput.value;
    task.category = el.editCategoryInput.value;
    task.dueDate = el.editDueInput.value;
    task.subtasks = state.editingSubtasks.map((s) => ({ ...s }));

    saveTasks();
    closeEditModal();
    render();
    showToast('Task updated');
  }

  // Toast
  function showToast(message, undoHandler) {
    clearTimeout(state.toastTimer);
    el.toastMessage.textContent = message;
    if (undoHandler) {
      el.toastAction.hidden = false;
      el.toastAction.onclick = () => {
        clearTimeout(state.toastTimer);
        el.toast.hidden = true;
        undoHandler();
      };
    } else {
      el.toastAction.hidden = true;
      el.toastAction.onclick = null;
    }
    el.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, undoHandler ? 5000 : 2400);
  }

  // Theme
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  }

  // Export / Import
  function exportTasks() {
    const payload = JSON.stringify(state.tasks, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-backup-${todayISO(0)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported tasks to JSON');
  }

  function importTasks(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        const cleaned = parsed.map(normalizeTask).filter(Boolean);
        if (cleaned.length === 0) {
          showToast('No valid tasks found in file.');
          return;
        }
        state.tasks = cleaned;
        saveTasks();
        render();
        showToast(`Imported ${cleaned.length} task${cleaned.length === 1 ? '' : 's'}`);
      } catch {
        showToast('Invalid JSON backup file.');
      } finally {
        el.importInput.value = '';
      }
    };
    reader.readAsText(file);
  }

  // Sidebar mobile toggle
  function openSidebar() {
    el.sidebar.classList.add('is-open');
    el.sidebarBackdrop.classList.add('is-open');
  }

  function closeSidebar() {
    el.sidebar.classList.remove('is-open');
    el.sidebarBackdrop.classList.remove('is-open');
  }

  // Event bindings
  document.querySelectorAll('.sidebar .nav-item[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveView(btn.dataset.view));
  });

  el.menuBtn.addEventListener('click', openSidebar);
  el.sidebarClose.addEventListener('click', closeSidebar);
  el.sidebarBackdrop.addEventListener('click', closeSidebar);

  el.themeToggle.addEventListener('click', toggleTheme);
  el.exportBtn.addEventListener('click', exportTasks);
  el.importInput.addEventListener('change', importTasks);

  el.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    render();
  });

  el.sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    render();
  });

  el.clearCompletedBtn.addEventListener('click', clearCompleted);
  el.addTaskForm.addEventListener('submit', addTask);

  el.detailsToggle.addEventListener('click', () => {
    const expanded = el.detailsToggle.getAttribute('aria-expanded') === 'true';
    el.detailsToggle.setAttribute('aria-expanded', String(!expanded));
    el.composerDetails.hidden = expanded;
    if (!expanded) el.taskNotesInput.focus();
  });

  el.resetFiltersBtn.addEventListener('click', () => {
    state.search = '';
    el.searchInput.value = '';
    state.activeView = 'all';
    render();
  });

  el.editModalClose.addEventListener('click', closeEditModal);
  el.editCancelBtn.addEventListener('click', closeEditModal);
  el.editTaskForm.addEventListener('submit', saveEditModal);
  el.addSubtaskBtn.addEventListener('click', addEditSubtask);
  el.editSubtaskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addEditSubtask();
    }
  });
  el.modalDeleteBtn.addEventListener('click', () => {
    const id = state.editingId;
    closeEditModal();
    if (id) deleteTask(id);
  });
  el.editModal.addEventListener('click', (e) => {
    if (e.target === el.editModal) closeEditModal();
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (!el.editModal.hidden) {
        closeEditModal();
      } else if (el.sidebar.classList.contains('is-open')) {
        closeSidebar();
      } else if (typing) {
        document.activeElement.blur();
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      el.searchInput.focus();
      return;
    }

    if (!typing && e.key === '/') {
      e.preventDefault();
      el.searchInput.focus();
    } else if (!typing && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      el.taskTitleInput.focus();
    }
  });

  // Initial render
  render();
})();
