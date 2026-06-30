/**
 * Sistema de Lista de Tarefas
 * Utiliza LocalStorage para persistência e ES6+ para manipulação do DOM.
 */

// Chave utilizada no LocalStorage
const STORAGE_KEY = 'todo-app-tasks';

// Referências aos elementos do DOM
const addTaskForm = document.getElementById('add-task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const pendingCountEl = document.getElementById('pending-count');
const completedCountEl = document.getElementById('completed-count');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const emptyState = document.getElementById('empty-state');

// Estado em memória das tarefas
let tasks = [];

/**
 * Ícones SVG inline — evita dependências externas
 */
const icons = {
  check: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
  undo: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
  edit: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  delete: `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
};

/**
 * Gera um ID único para cada tarefa
 * @returns {string}
 */
const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

/**
 * Carrega tarefas salvas do LocalStorage
 * @returns {Array<{id: string, text: string, completed: boolean}>}
 */
const loadTasks = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    console.warn('Não foi possível carregar as tarefas salvas.');
    return [];
  }
};

/**
 * Persiste o array de tarefas no LocalStorage
 */
const saveTasks = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
};

/**
 * Ordena tarefas: pendentes primeiro, concluídas depois
 * @returns {Array}
 */
const getSortedTasks = () =>
  [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed));

/**
 * Atualiza contadores e estado do botão "Limpar concluídas"
 */
const updateStats = () => {
  const pending = tasks.filter((t) => !t.completed).length;
  const completed = tasks.filter((t) => t.completed).length;

  pendingCountEl.textContent = pending;
  completedCountEl.textContent = completed;

  // Animação sutil ao alterar contadores
  [pendingCountEl, completedCountEl].forEach((el) => {
    el.classList.remove('is-updating');
    void el.offsetWidth; // força reflow para reiniciar animação
    el.classList.add('is-updating');
  });

  clearCompletedBtn.disabled = completed === 0;
  emptyState.hidden = tasks.length > 0;
};

/**
 * Cria o elemento HTML de uma tarefa
 * @param {{id: string, text: string, completed: boolean}} task
 * @returns {HTMLLIElement}
 */
const createTaskElement = (task) => {
  const li = document.createElement('li');
  li.className = `task-item${task.completed ? ' is-completed' : ''}`;
  li.dataset.id = task.id;
  li.setAttribute('role', 'listitem');

  // Texto da tarefa
  const textSpan = document.createElement('span');
  textSpan.className = 'task-item__text';
  textSpan.textContent = task.text;

  // Container de ações (concluir, editar, excluir)
  const actions = document.createElement('div');
  actions.className = 'task-item__actions';

  // Botão concluir / desmarcar
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = `btn btn--icon btn--toggle btn--success${task.completed ? ' is-done' : ''}`;
  toggleBtn.innerHTML = task.completed ? icons.undo : icons.check;
  toggleBtn.setAttribute(
    'aria-label',
    task.completed ? 'Desmarcar tarefa' : 'Marcar como concluída'
  );
  toggleBtn.addEventListener('click', () => toggleTask(task.id));

  // Botão editar
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn--icon';
  editBtn.innerHTML = icons.edit;
  editBtn.setAttribute('aria-label', 'Editar tarefa');
  editBtn.addEventListener('click', () => startEdit(task.id));

  // Botão excluir
  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn--icon btn--danger';
  deleteBtn.innerHTML = icons.delete;
  deleteBtn.setAttribute('aria-label', 'Excluir tarefa');
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  actions.append(toggleBtn, editBtn, deleteBtn);
  li.append(textSpan, actions);

  return li;
};

/**
 * Renderiza toda a lista de tarefas no DOM
 */
const renderTasks = () => {
  taskList.innerHTML = '';
  getSortedTasks().forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });
  updateStats();
};

/**
 * Adiciona uma nova tarefa
 * @param {string} text
 */
const addTask = (text) => {
  const trimmed = text.trim();
  if (!trimmed) return;

  tasks.push({
    id: generateId(),
    text: trimmed,
    completed: false,
  });

  saveTasks();
  renderTasks();
};

/**
 * Alterna o estado de conclusão de uma tarefa
 * @param {string} id
 */
const toggleTask = (id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const li = taskList.querySelector(`[data-id="${id}"]`);

  // Feedback visual antes de atualizar
  if (!task.completed && li) {
    li.classList.add('is-completing');
    setTimeout(() => {
      task.completed = true;
      saveTasks();
      renderTasks();
    }, 450);
    return;
  }

  task.completed = !task.completed;
  saveTasks();
  renderTasks();
};

/**
 * Inicia modo de edição inline para uma tarefa
 * @param {string} id
 */
const startEdit = (id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const li = taskList.querySelector(`[data-id="${id}"]`);
  const textSpan = li.querySelector('.task-item__text');
  const actions = li.querySelector('.task-item__actions');

  // Substitui texto por input de edição
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-item__edit-input';
  input.value = task.text;
  input.maxLength = 200;
  input.setAttribute('aria-label', 'Editar texto da tarefa');

  textSpan.replaceWith(input);
  actions.hidden = true;
  input.focus();
  input.select();

  // Confirma edição ao pressionar Enter ou perder foco
  const finishEdit = () => {
    const newText = input.value.trim();

    if (newText && newText !== task.text) {
      task.text = newText;
      saveTasks();
    }

    renderTasks();
  };

  input.addEventListener('blur', finishEdit, { once: true });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      input.blur();
    }
    if (e.key === 'Escape') {
      renderTasks();
    }
  });
};

/**
 * Remove uma tarefa com animação
 * @param {string} id
 */
const deleteTask = (id) => {
  const li = taskList.querySelector(`[data-id="${id}"]`);
  if (li) {
    li.classList.add('is-removing');
    setTimeout(() => {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks();
      renderTasks();
    }, 300);
    return;
  }

  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  renderTasks();
};

/**
 * Remove todas as tarefas concluídas
 */
const clearCompleted = () => {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  renderTasks();
};

// --- Event Listeners ---

// Submissão do formulário de nova tarefa
addTaskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

// Limpar tarefas concluídas
clearCompletedBtn.addEventListener('click', clearCompleted);

// --- Inicialização ---

tasks = loadTasks();
renderTasks();
