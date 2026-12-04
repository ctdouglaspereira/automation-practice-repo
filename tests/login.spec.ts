// Load the two tools we need from Playwright: `test` to define a test, `expect` to check results.
import { test, expect } from '@playwright/test';

test('standard_user can log in and sees a welcome message', async ({ page }) => {
  // Open the login page. "/login" is added to the site address set in playwright.config.ts.
  await page.goto('/login');

  // Find the fields by their visible labels, the same way a person would, then type into them.
  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');

  // Click the "Log in" button to send the form.
  await page.getByRole('button', { name: 'Log in' }).click();

  // After logging in, the site sends us to the dashboard, which lives at "/".
  await expect(page).toHaveURL('/');

  // The big heading should greet the user by name. `expect` keeps retrying for a few
  // seconds, so we don't need to add any manual waiting while the page loads.
  await expect(page.getByRole('heading', { name: 'Welcome, Sam Standard!' })).toBeVisible();
});

// The tests below try to log in the wrong way and check the red error box.
// The error box has role="alert", so screen readers announce it, and we can find it the same way.
// `toHaveText` checks the WHOLE text, so a small typo in the message would make the test fail.

test('shows an error when the username is empty', async ({ page }) => {
  await page.goto('/login');

  // Fill in only the password and leave the username empty on purpose.
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Username is required.');
  // We should still be on the login page, because the login did not happen.
  await expect(page).toHaveURL('/login');
});

test('shows an error when the password is empty', async ({ page }) => {
  await page.goto('/login');

  // Fill in only the username and leave the password empty on purpose.
  await page.getByLabel('Username').fill('standard_user');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Password is required.');
  await expect(page).toHaveURL('/login');
});

test('shows an error when the password is wrong', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Username').fill('standard_user');
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();

  // The site doesn't say which part was wrong. That's on purpose: it stops strangers
  // from finding out which usernames exist.
  await expect(page.getByRole('alert')).toHaveText('Invalid username or password.');
  await expect(page).toHaveURL('/login');
});

test('shows an error when the user is locked out', async ({ page }) => {
  await page.goto('/login');

  // locked_user has the right password, but the site has blocked this account.
  await page.getByLabel('Username').fill('locked_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Sorry, this user has been locked out.');
  await expect(page).toHaveURL('/login');
});

test('slow_user sees a loading button, then the dashboard', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Username').fill('slow_user');
  await page.getByLabel('Password', { exact: true }).fill('practice123');
  await page.getByRole('button', { name: 'Log in' }).click();

  // While the server takes its time (about 3 seconds for this user), the button text
  // changes. The "…" here is one special character (an ellipsis), not three dots,
  // because that is exactly what the site shows.
  const loadingButton = page.getByRole('button', { name: 'Logging in…' });
  await expect(loadingButton).toBeVisible();
  // The button is also switched off, so people can't click it twice.
  await expect(loadingButton).toBeDisabled();

  // Normally `expect` waits up to 5 seconds. This login takes about 3, so we allow
  // 10 seconds to be safe on a slow computer. We still don't use a fixed wait:
  // the check passes as soon as the heading appears.
  await expect(page.getByRole('heading', { name: 'Welcome, Sly Slow!' })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page).toHaveURL('/');
});

test('the Show button reveals the password and hides it again', async ({ page }) => {
  await page.goto('/login');

  const passwordField = page.getByLabel('Password', { exact: true });
  await passwordField.fill('practice123');

  // A password field has type="password", which makes the browser show dots instead of letters.
  await expect(passwordField).toHaveAttribute('type', 'password');

  // Click "Show". The button's hidden label for screen readers is "Show password".
  await page.getByRole('button', { name: 'Show password' }).click();

  // Now the field has type="text", so the letters are visible. What we typed is still there.
  await expect(passwordField).toHaveAttribute('type', 'text');
  await expect(passwordField).toHaveValue('practice123');

  // The same button now says "Hide" (its screen-reader label becomes "Hide password").
  const hideButton = page.getByRole('button', { name: 'Hide password' });
  await expect(hideButton).toHaveText('Hide');

  // Click it again, and the password goes back to dots.
  await hideButton.click();
  await expect(passwordField).toHaveAttribute('type', 'password');
  await expect(page.getByRole('button', { name: 'Show password' })).toHaveText('Show');
});
