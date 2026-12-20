import { test, expect } from '@playwright/test';

async function login(page: import('@playwright/test').Page, accountIndex: number) {
  await page.goto('/portal');
  await expect(page.getByRole('heading', { name: 'Xoş gəldiniz' })).toBeVisible();
  await page.locator('.portal-demo-account-grid > button').nth(accountIndex).click();
  await page.getByRole('button', { name: /Portala daxil ol/ }).click();
  await expect(page.locator('.portal-employee-welcome, .portal-head-focus, .portal-head-metrics').first()).toBeVisible();
}

async function openIncomingDocument(page: import('@playwright/test').Page, subject: string) {
  await page.getByRole('button', { name: /^Gələn sənədlər/ }).click();
  await page.locator('.portal-document-name').filter({ hasText: subject }).click();
  await expect(page.getByRole('dialog', { name: subject })).toBeVisible();
}

test('responsible recipient sees automatic persisted AI validation with actionable findings', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await login(page, 1);
  await openIncomingDocument(page, 'Rəsmi sorğunun qeydiyyata alınması');
  await expect(page.getByText('AI yoxlaması tamamlanıb', { exact: true })).toBeVisible();
  await expect(page.getByText('AI: imza və qoşma insan tərəfindən yoxlanmalıdır', { exact: true })).toBeVisible();
  await expect(page.getByText(/Təsdiqlənmiş xəta ·/).first()).toBeVisible();
  await expect(page.getByText(/İnsan təsdiqi tələb edir · AI/).first()).toBeVisible();
  await page.getByText('AI: imza və qoşma insan tərəfindən yoxlanmalıdır', { exact: true }).click();
  await expect(page.getByText('Orijinal imzanı və qoşma səhifələrini müqayisə edin.', { exact: true })).toBeVisible();
  await expect(page.getByText(/sənədin hüquqi etibarlılığı barədə yekun qərar deyil/)).toBeVisible();
  expect(errors).toEqual([]);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Xoş gəldiniz, Nigar/ })).toBeVisible();
  await openIncomingDocument(page, 'Rəsmi sorğunun qeydiyyata alınması');
  await expect(page.getByText('AI yoxlaması tamamlanıb', { exact: true })).toBeVisible();
});

test('authorized sender sees the same report read-only and backend blocks private documents', async ({ page }) => {
  await login(page, 1);
  await openIncomingDocument(page, 'İş yerindən arayışın hazırlanması');
  await expect(page.getByText('AI yoxlaması tamamlanıb', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sənəd pəncərəsini bağla' }).click();
  await page.getByRole('button', { name: 'Portalda çıxış' }).click();
  await expect(page.getByRole('heading', { name: 'Xoş gəldiniz' })).toBeVisible();
  await page.locator('.portal-demo-account-grid > button').nth(0).click();
  await page.getByRole('button', { name: /Portala daxil ol/ }).click();
  await expect(page.getByRole('heading', { name: /Xoş gəldiniz, Rəşad/ })).toBeVisible();
  await page.getByRole('button', { name: /^Göndərilən sənədlər/ }).click();
  await page.locator('.portal-document-name').filter({ hasText: 'İş yerindən arayışın hazırlanması' }).click();
  await expect(page.getByText('AI yoxlaması tamamlanıb', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Yenidən AI yoxla' })).toHaveCount(0);
  const statuses = await page.evaluate(async () => ({
    privateDocument: (await fetch('/api/documents/DOC-2026-1050')).status,
    rerun: (await fetch('/api/documents/DOC-2026-1051/validation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"force":true}' })).status,
  }));
  expect(statuses).toEqual({ privateDocument: 404, rerun: 403 });
});

test('existing attachments and signing workflow still persist after API migration', async ({ page }) => {
  await login(page, 1);
  await openIncomingDocument(page, 'Rəsmi sorğunun qeydiyyata alınması');
  await page.locator('.portal-attachment-button').first().click();
  await expect(page.getByRole('heading', { name: 'Resmi-sorgu.pdf' })).toBeVisible();
  await page.getByRole('button', { name: 'Qoşma pəncərəsini bağla' }).click();
  await page.getByRole('button', { name: 'Sənəd pəncərəsini bağla' }).click();
  await page.locator('.portal-document-name').filter({ hasText: 'Tələbələr üçün arayışların hazırlanması' }).click();
  await expect(page.getByText('AI yoxlaması tamamlanıb', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Viza qoy', exact: true }).click();
  await page.getByPlaceholder('6 rəqəmli kod').fill('123456');
  await page.locator('.portal-signature-consent').click();
  await page.getByRole('button', { name: /Viza qoy və imzala/ }).click();
  await expect(page.getByText('Sənədə viza qoyulub', { exact: true })).toBeVisible();
  const persisted = await page.evaluate(async () => (await (await fetch('/api/documents/DOC-2026-1045')).json()).document.status);
  expect(persisted).toBe('signed');
});

test('existing student portal renders without regression', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sənəd tələbi', exact: true }).first()).toBeVisible();
  await expect(page.locator('.document-type')).toHaveCount(3);
});
