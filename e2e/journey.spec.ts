import { expect, test } from '@playwright/test'

// Needs the local database: npm run db:start
test('a new member signs up, logs a year, compares programs and shares', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const id = Date.now().toString(36)
  await page.goto('/')
  await page.getByLabel('Email').fill(`${id}@e2e.test`)
  await page.getByLabel('Password').fill('test-password-1')
  await page.getByRole('button', { name: 'Create account' }).click()

  // Set up: Delta Gold + Platinum card
  await expect(page.getByRole('heading', { name: 'Set up your programs' })).toBeVisible()
  await page.getByLabel('SkyMiles status').selectOption({ label: 'Gold Medallion' })
  await page.getByLabel('Delta SkyMiles Platinum').check()
  await expect(page.getByLabel('Delta SkyMiles Platinum')).toBeChecked()
  await page.getByRole('button', { name: 'Add activity' }).click()

  await page.getByLabel('From').fill('atl')
  await page.getByLabel('To', { exact: true }).fill('lax')
  await page.getByLabel('Fare before taxes ($)').fill('1000')
  await page.getByRole('button', { name: 'Add flight' }).click()
  await expect(page.getByText('Flight added')).toBeVisible()

  await page.getByRole('button', { name: 'Card spending' }).click()
  await page.getByLabel('Amount ($)').fill('500')
  await page.getByRole('button', { name: 'Add spending' }).click()
  await expect(page.getByText('Spending added')).toBeVisible()

  await page.getByRole('button', { name: 'Benefits used' }).click()
  await page.getByLabel('Companion ticket').check()
  await page.getByLabel('$ per ticket').fill('300')
  await page.getByLabel('Free checked bag').check()
  await page.getByLabel('How many').first().fill('2')
  await page.getByRole('button', { name: 'Add 2 benefits worth $380' }).click()
  await expect(page.getByText('Benefits added')).toBeVisible()

  // Same hand-worked figures as supabase/tests: $144 points + $380 benefits - $350 fee
  await page.getByRole('link', { name: 'My value' }).click()
  await expect(page.locator('.hero')).toHaveText('$174')
  await page.getByRole('link', { name: 'Compare', exact: true }).click()
  await expect(page.locator('.bar-row', { hasText: 'Atmos Rewards' }).locator('.bar-value')).toHaveText('$450')

  // Edit, then delete
  await page.getByRole('link', { name: 'Activity', exact: true }).click()
  await page.getByRole('button', { name: 'Edit ATL to LAX' }).click()
  await page.getByLabel('Fare before taxes ($)').fill('2000')
  await page.getByRole('button', { name: 'Save flight' }).click()
  await expect(page.locator('.ledger')).toContainText('$2,000')
  await page.getByRole('button', { name: 'Delete ATL to LAX' }).click()
  await page.getByRole('button', { name: 'Confirm delete' }).click()
  await expect(page.locator('.ledger')).not.toContainText('ATL to LAX')

  // A card with activity cannot be removed by accident
  await page.getByRole('link', { name: 'Profile' }).click()
  await page.getByLabel('Delta SkyMiles Platinum').click()
  await expect(page.getByRole('alert')).toContainText('still has activity')
  await page.getByLabel('Handle').fill(`t_${id}`)
  await page.getByLabel('Share my totals').check()
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Saved')).toBeVisible()

  await page.getByRole('link', { name: 'Community' }).click()
  await expect(page.locator('tr.mine')).toBeVisible()
  // Stop sharing again, so test accounts don't pile up on the board
  await page.getByRole('link', { name: 'Profile' }).click()
  await page.getByLabel('Share my totals').uncheck()
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Saved')).toBeVisible()

  // Delete the account, then check the sign-in no longer works
  const remove = page.getByRole('button', { name: 'Delete my account' })
  await remove.click()
  const forever = page.getByRole('button', { name: 'Delete forever' })
  await expect(forever).toBeDisabled()
  await page.getByLabel('Type DELETE to confirm').fill('DELETE')
  await forever.click()
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign in instead' }).click()
  await page.getByLabel('Email').fill(`${id}@e2e.test`)
  await page.getByLabel('Password').fill('test-password-1')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid login credentials')
  expect(errors).toEqual([])
})

test('the demo account works on every page and on a phone', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Open the demo account' }).click()
  await expect(page.locator('.hero')).toBeVisible()
  for (const [w, name] of [[1280, 'desktop'], [375, 'phone']] as const) {
    await page.setViewportSize({ width: w, height: 900 })
    for (const path of ['/', '/activity', '/activity?add=benefit', '/compare', '/community', '/community/sfo_wei', '/profile']) {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.getByRole('alert')).toHaveCount(0)
      await page.waitForLoadState('networkidle')
      if (w === 375) await expect(page.getByRole('link', { name: 'Profile' })).toBeInViewport({ ratio: 1 })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `${path} at ${w}px scrolls sideways`).toBeLessThanOrEqual(0)
      await page.screenshot({ path: `test-results/shots/${name}${path.replace(/\W+/g, '-')}.png`, fullPage: true })
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Next 12 months' }).click()
  await expect(page.getByRole('heading', { name: 'What your plans would return' })).toBeVisible()
  await expect(page.locator('.hero')).toHaveText('$869')
})

test('anyone can read the privacy page, on any screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'How we handle your data' }).click()
  await expect(page.getByRole('heading', { name: 'Privacy', level: 1 })).toBeVisible()
  await page.setViewportSize({ width: 375, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await page.screenshot({ path: 'test-results/shots/phone-privacy.png', fullPage: true })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open the demo account' }).click()
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { name: 'Privacy', level: 1 })).toBeVisible()
})
