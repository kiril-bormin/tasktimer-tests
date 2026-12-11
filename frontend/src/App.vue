<template>
  <main class="container">
    <header class="header"><h1>TaskTimer</h1></header>
    <div class="toolbar">
      <button class="btn-primary" type="button" :disabled="loading || busy" :aria-expanded="showCreate" @click="openCreate">
        + Ajouter une tâche
      </button>
    </div>

    <section v-if="showCreate" class="card">
      <h2>Nouvelle tâche</h2>
      <form @submit.prevent="createTask">
        <div class="form-row">
          <label>Titre <input ref="createTitle" v-model="form.title" :disabled="busy" /></label>
          <label>
            Priorité
            <select v-model="form.priority" :disabled="busy">
              <option v-for="(label, value) in priorities" :key="value" :value="value">{{ label }}</option>
            </select>
          </label>
        </div>
        <label>Description <textarea v-model="form.description" rows="2" :disabled="busy" /></label>
        <div class="actions">
          <button class="btn-primary" :disabled="busy" type="submit">Ajouter</button>
          <button class="btn-secondary" :disabled="busy" type="button" @click="closeCreate">Annuler</button>
        </div>
        <p v-if="createError" class="error" role="alert">Erreur : {{ createError }}</p>
      </form>
    </section>

    <section class="list" aria-labelledby="tasks-heading">
      <h2 id="tasks-heading">Tâches</h2>
      <p v-if="loading" role="status">Chargement des tâches…</p>
      <div v-else-if="loadError">
        <button class="btn-primary" type="button" :disabled="busy" @click="loadTasks">Réessayer</button>
        <p class="error" role="alert">Erreur : {{ loadError }}</p>
      </div>
      <p v-else-if="!tasks.length" class="empty">Aucune tâche</p>
      <ul v-if="tasks.length">
        <li v-for="task in tasks" :key="task._id" class="item">
          <form v-if="editId === task._id" @submit.prevent="saveEdit(task._id)">
            <div class="form-row">
              <label>Titre <input v-model="edit.title" :disabled="busy" /></label>
              <label>
                Priorité
                <select v-model="edit.priority" :disabled="busy">
                  <option v-for="(label, value) in priorities" :key="value" :value="value">{{ label }}</option>
                </select>
              </label>
            </div>
            <label>Description <textarea v-model="edit.description" rows="2" :disabled="busy" /></label>
            <div class="actions">
              <button class="btn-primary" :disabled="busy" type="submit">Enregistrer</button>
              <button class="btn-secondary" :disabled="busy" type="button" @click="cancelEdit">Annuler</button>
            </div>
          </form>
          <div v-else class="task-summary">
            <div>
              <strong>{{ task.title || 'Sans titre' }}</strong>
              <span class="priority">{{ priorities[task.priority] ?? 'Priorité inconnue' }}</span>
              <p v-if="task.description" class="description">{{ task.description }}</p>
            </div>
            <div class="actions">
              <button class="btn-primary" :disabled="loading || busy" type="button" @click="startEdit(task)">Modifier</button>
              <button class="btn-primary" :disabled="loading || busy" type="button" @click="deleteTask(task._id)">Supprimer</button>
            </div>
          </div>
          <p v-if="rowError?.id === task._id" class="error" role="alert">Erreur : {{ rowError.message }}</p>
        </li>
      </ul>
    </section>
  </main>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue';

const API = '/api/tasks';
const priorities = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };
const emptyTask = () => ({ title: '', priority: 'medium', description: '' });
const tasks = ref([]);
const loading = ref(true);
const busy = ref(false);
const showCreate = ref(false);
const createTitle = ref(null);
const form = ref(emptyTask());
const edit = ref(emptyTask());
const editId = ref(null);
const loadError = ref('');
const createError = ref('');
const rowError = ref(null);

async function request(path = '', method = 'GET', payload) {
  const options = { method };
  if (payload) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(payload);
  }

  const response = await fetch(`${API}${path}`, options).catch(() => {
    throw new Error('Impossible de joindre le serveur.');
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `La requête a échoué (HTTP ${response.status}).`);
  }

  if (response.status !== 204) return response.json();
}

async function loadTasks() {
  loading.value = true;
  loadError.value = '';
  try {
    tasks.value = await request();
  } catch (error) {
    loadError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function openCreate() {
  cancelEdit();
  showCreate.value = true;
  await nextTick();
  createTitle.value?.focus();
}

function closeCreate() {
  showCreate.value = false;
  form.value = emptyTask();
  createError.value = '';
}

function validateTask(task) {
  if (!task.title.trim()) return 'Le titre est obligatoire.';
  if (!Object.hasOwn(priorities, task.priority)) return 'Sélectionne une priorité valide.';
  return '';
}

async function createTask() {
  if (busy.value || loading.value) return;
  createError.value = validateTask(form.value);
  if (createError.value) return;
  busy.value = true;
  try {
    const task = await request('', 'POST', form.value);
    tasks.value = [...tasks.value, task];
    closeCreate();
  } catch (error) {
    createError.value = error.message;
  } finally {
    busy.value = false;
  }
}

function startEdit(task) {
  showCreate.value = false;
  editId.value = task._id;
  edit.value = {
    title: task.title ?? '',
    priority: Object.hasOwn(priorities, task.priority) ? task.priority : 'medium',
    description: task.description ?? '',
  };
  rowError.value = null;
}

function cancelEdit() {
  editId.value = null;
  rowError.value = null;
}

async function saveEdit(id) {
  if (busy.value || loading.value) return;
  const message = validateTask(edit.value);
  if (message) {
    rowError.value = { id, message };
    return;
  }

  rowError.value = null;
  busy.value = true;
  try {
    const updated = await request(`/${id}`, 'PUT', edit.value);
    tasks.value = tasks.value.map((task) => task._id === id ? updated : task);
    cancelEdit();
  } catch (error) {
    rowError.value = { id, message: error.message };
  } finally {
    busy.value = false;
  }
}

async function deleteTask(id) {
  if (busy.value || loading.value) return;
  rowError.value = null;
  busy.value = true;
  try {
    await request(`/${id}`, 'DELETE');
    tasks.value = tasks.value.filter((task) => task._id !== id);
  } catch (error) {
    rowError.value = { id, message: error.message };
  } finally {
    busy.value = false;
  }
}

onMounted(loadTasks);
</script>

<style>
:root { --blue: #007bff; --blue-hover: #0056b3; --border: #c9d1d9; }
* { box-sizing: border-box; }
body { margin: 0; background: #f8fafc; color: #000; font: 14px Arial, sans-serif; }
button, input, select, textarea { font: inherit; }
.container { max-width: 900px; margin: 0 auto; padding: 24px; }
.header { background: var(--blue-hover); color: #fff; padding: 16px; border-radius: 12px; }
.header h1 { margin: 0; }
.toolbar, .card { margin: 16px 0; }
.card, .item { background: #fff; border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
.card h2 { margin-top: 0; }
.form-row { display: flex; flex-wrap: wrap; gap: 12px; }
.form-row label { flex: 1 1 180px; }
label { display: grid; gap: 4px; margin-bottom: 10px; }
input, select, textarea { width: 100%; border: 1px solid #74818c; border-radius: 6px; padding: 8px; }
button { border: 1px solid transparent; border-radius: 6px; padding: 8px 12px; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--blue-hover); outline-offset: 2px; }
.btn-primary { background: var(--blue); color: #000; }
.btn-primary:hover:not(:disabled) { background: var(--blue-hover); color: #fff; }
.btn-secondary { background: #eef2f6; border-color: var(--border); color: #000; }
.list ul { list-style: none; padding: 0; }
.item { margin-bottom: 10px; }
.task-summary { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; }
.task-summary > div:first-child { min-width: 0; overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.priority { margin-left: 8px; }
.description { margin: 6px 0 0; white-space: pre-wrap; }
.error { margin: 8px 0 0; background: #ffeef0; color: #c1121f; padding: 8px; border-radius: 6px; }
.empty { color: #46525e; }
</style>
