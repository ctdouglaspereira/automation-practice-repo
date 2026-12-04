import { test, expect } from '@playwright/test';

test('after logging out, protected pages send you back to login', async ({ page }) => {
  // Log in first, so we have something to log out of.
  await page.goto('/login');
  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Sam Standard!' })).toBeVisible();

  // Click "Logout" in the header at the top of the page.
  await page.getByRole('button', { name: 'Logout' }).click();

  // The site takes us back to the login page and shows a short message.
  // (The "?loggedOut=1" part of the address is what tells the page to show that message.)
  await expect(page).toHaveURL('/login?loggedOut=1');
  await expect(page.getByText('You have been logged out.')).toBeVisible();

  // Now try to open a page that only logged-in users may see, by typing its address.
  await page.goto('/todos');

  // Logging out deleted our session cookie (the browser's "I'm logged in" ticket), so the
  // server sends us to the login page instead. "next=%2Ftodos" means "after you log in,
  // go to /todos" (%2F is how a "/" is written inside a web address).
  await expect(page).toHaveURL('/login?next=%2Ftodos');
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});
