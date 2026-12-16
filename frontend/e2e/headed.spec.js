import { expect, test } from '@playwright/test';

const apiPort = process.env.TASKTIMER_TEST_PORT ?? '43100';
const api = `http://127.0.0.1:${apiPort}`;

test.use({
  headless: false,
  launchOptions: { slowMo: 250 },
});

test.beforeEach(async ({ request }) => {
  const response = await request.post(`${api}/__test/reset`);
  expect(response.status()).toBe(204);
});

test('E2E-05 · parcours complet avec navigateur visible (ajout, modification, suppression)', async ({ page }) => {
  const list = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Tâches' }) });

  await page.goto('/');
  await expect(list.getByText('Lire le CDC')).toBeVisible();

  await page.getByRole('button', { name: '+ Ajouter une tâche' }).click();
  await page.getByRole('textbox', { name: 'Titre', exact: true }).fill('Préparer la démo');
  await page.getByRole('combobox', { name: 'Priorité' }).selectOption({ label: 'Élevée' });
  await page.getByRole('textbox', { name: 'Description', exact: true }).fill('Parcours visible dans Chromium');
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();

  const createdItem = list.getByRole('listitem').filter({ hasText: 'Préparer la démo' });
  await expect(createdItem).toBeVisible();
  await expect(createdItem).toContainText('Élevée');
  await expect(createdItem).toContainText('Parcours visible dans Chromium');

  await page.reload();
  await expect(createdItem).toBeVisible();

  await createdItem.getByRole('button', { name: 'Modifier', exact: true }).click();
  const editForm = list.locator('form');
  await editForm.getByRole('textbox', { name: 'Titre', exact: true }).fill('Démo prête');
  await editForm.getByRole('combobox', { name: 'Priorité' }).selectOption({ label: 'Faible' });
  await editForm.getByRole('textbox', { name: 'Description', exact: true }).fill('Vérifiée avec navigateur visible');
  await editForm.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  const updatedItem = list.getByRole('listitem').filter({ hasText: 'Démo prête' });
  await expect(updatedItem).toBeVisible();
  await expect(updatedItem).toContainText('Faible');
  await expect(updatedItem).toContainText('Vérifiée avec navigateur visible');

  await page.reload();
  await expect(updatedItem).toBeVisible();

  await updatedItem.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(updatedItem).toHaveCount(0);

  await page.reload();
  await expect(updatedItem).toHaveCount(0);
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list.getByText('Lire le CDC')).toBeVisible();
});
