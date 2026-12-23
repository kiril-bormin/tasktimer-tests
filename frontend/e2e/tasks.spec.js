import { expect, test } from '@playwright/test';

const apiPort = process.env.TASKTIMER_TEST_PORT ?? '43100';
const api = `http://127.0.0.1:${apiPort}`;
const title = (page) => page.getByRole('textbox', { name: 'Titre', exact: true }).or(page.getByPlaceholder('Titre…'));
const description = (page) => page.getByRole('textbox', { name: 'Description', exact: true }).or(page.getByPlaceholder('Description…'));
const taskList = (page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Tâches' }) });
const addButton = (page) => page.getByRole('button', { name: /^(\+ Ajouter une tâche|Create task)$/ });
const submit = (page) => page.getByRole('button', { name: /^(Ajouter|Create)$/ });
const priority = (page) => page.getByRole('combobox').first();

async function openForm(page) {
  if (!(await title(page).isVisible())) await addButton(page).click();
}

// Sur la version initiale (B-01), la liste reste vide tant que « Create task » n’est pas cliqué.
// Ce chargement explicite ne s’active que si ce bouton buggé existe, afin d’isoler B-03, B-04 et B-05 de B-01.
async function ensureTasksLoaded(page, expectedText = 'Lire le CDC') {
  const buggyLoadButton = page.getByRole('button', { name: 'Create task', exact: true });
  if (await buggyLoadButton.isVisible()) await buggyLoadButton.click();
  await expect(taskList(page).getByText(expectedText, { exact: false })).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  const response = await request.post(`${api}/__test/reset`);
  expect(response.status()).toBe(204);
});

test('E2E-01a · charge automatiquement la liste à l’ouverture', async ({ page }) => {
  await page.goto('/');
  await expect(taskList(page).getByText('Lire le CDC', { exact: false })).toBeVisible();
});

test('E2E-01b · ajoute une tâche et la conserve après rechargement', async ({ page, request }) => {
  await page.goto('/');
  await openForm(page);
  await title(page).fill('Faire les tests');
  await priority(page).selectOption({ label: 'Moyenne' });
  const createResponse = page.waitForResponse(
    (response) => response.url().endsWith('/api/tasks') && response.request().method() === 'POST',
  );
  await submit(page).click();
  expect((await createResponse).status()).toBe(201);
  await expect(taskList(page).getByText('Faire les tests')).toBeVisible();

  await page.reload();
  await ensureTasksLoaded(page, 'Faire les tests');
  const tasks = await (await request.get(`${api}/api/tasks`)).json();
  expect(tasks.some((item) => item.title === 'Faire les tests' && item.priority === 'medium')).toBe(true);
});

test('E2E-02a · modifie une tâche et conserve la modification après rechargement', async ({ page, request }) => {
  const [initialTask] = await (await request.get(`${api}/api/tasks`)).json();
  await page.goto('/');
  await ensureTasksLoaded(page, 'Lire le CDC');

  const row = taskList(page).getByRole('listitem').first();
  await expect(row).toContainText('Lire le CDC');
  await row.getByRole('button', { name: /^(Modifier|Edit)$/ }).click();
  await row.locator('input').first().fill('CDC relu');
  const updateResponse = page.waitForResponse(
    (response) => response.url().includes('/api/tasks/') && response.request().method() === 'PUT',
  );
  await row.getByRole('button', { name: /^(Enregistrer|Save)$/ }).click();
  const response = await updateResponse;
  expect(response.url()).toContain(`/api/tasks/${initialTask._id}`);
  expect(response.status()).toBe(200);
  await expect(taskList(page).getByText('CDC relu')).toBeVisible();

  await page.reload();
  await ensureTasksLoaded(page, 'CDC relu');
  const [stored] = await (await request.get(`${api}/api/tasks`)).json();
  expect(stored.title).toBe('CDC relu');
});

test('E2E-02b · supprime une tâche et conserve la suppression après rechargement', async ({ page, request }) => {
  const [initialTask] = await (await request.get(`${api}/api/tasks`)).json();
  await page.goto('/');
  await ensureTasksLoaded(page, 'Lire le CDC');

  const row = taskList(page).getByRole('listitem').first();
  await expect(row).toContainText('Lire le CDC');
  const deleteResponse = page.waitForResponse(
    (response) => response.url().includes(`/api/tasks/${initialTask._id}`),
  );
  await row.getByRole('button', { name: /^(Supprimer|Delete)$/ }).click();
  const response = await deleteResponse;
  expect(response.request().method()).toBe('DELETE');
  expect(response.status()).toBe(204);
  await expect(taskList(page).getByText('Aucune tâche')).toBeVisible();

  await page.reload();
  await expect(taskList(page).getByText('Aucune tâche')).toBeVisible();
  await expect(taskList(page).getByText('Lire le CDC')).toHaveCount(0);
  expect(await (await request.get(`${api}/api/tasks`)).json()).toEqual([]);
});

test('E2E-03 · titre vide, message visible et saisie conservée', async ({ page }) => {
  await page.goto('/');
  await openForm(page);
  await priority(page).selectOption('high');
  await description(page).fill('Description à conserver');
  await submit(page).click();
  await expect(page.getByRole('alert')).toContainText('Erreur : Le titre est obligatoire.');
  await expect(description(page)).toHaveValue('Description à conserver');
  await expect(priority(page)).toHaveValue('high');
  await expect(taskList(page).getByRole('listitem')).toHaveCount(1);
});

for (const failure of ['serveur', 'réseau']) {
  test(`E2E-04 · erreur ${failure}, saisie et liste conservées`, async ({ page }) => {
    await page.route('**/api/tasks', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      if (failure === 'réseau') return route.abort();
      return route.fulfill({ status: 500, json: { error: 'Erreur interne du serveur.' } });
    });
    await page.goto('/');
    await openForm(page);
    await title(page).fill('Une tâche à ajouter');
    await description(page).fill('Description à conserver');
    await submit(page).click();
    await expect(page.getByRole('alert')).toContainText(
      failure === 'réseau' ? 'Erreur : Impossible de joindre le serveur.' : 'Erreur : Erreur interne du serveur.',
    );
    await expect(title(page)).toHaveValue('Une tâche à ajouter');
    await expect(description(page)).toHaveValue('Description à conserver');
    await expect(taskList(page).getByRole('listitem')).toHaveCount(1);
    await expect(taskList(page).getByText('Lire le CDC')).toBeVisible();
  });
}

test('UI-01 · libellés français et charte de l’interface', async ({ page }) => {
  await page.goto('/');
  const add = addButton(page);
  await expect(add).toHaveCSS('background-color', 'rgb(0, 123, 255)');
  await expect(add).toHaveText('+ Ajouter une tâche');
  await add.hover();
  await expect(add).toHaveCSS('background-color', 'rgb(0, 86, 179)');
  await expect(page.locator('main')).toHaveCSS('font-family', /^(Arial|Roboto)/i);
  await expect(page.locator('main')).toHaveCSS('font-size', '14px');
  const firstTask = taskList(page).getByRole('listitem').first();
  await expect(firstTask).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(firstTask).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(firstTask.getByRole('button', { name: 'Modifier' })).toHaveCSS('background-color', 'rgb(0, 123, 255)');
  await add.click();
  await expect(page.locator('select option')).toHaveText(['Faible', 'Moyenne', 'Élevée']);
  await submit(page).click();
  const alert = page.getByRole('alert');
  await expect(alert).toHaveCSS('color', 'rgb(193, 18, 31)');
  await expect(alert).toHaveCSS('background-color', 'rgb(255, 238, 240)');
});
