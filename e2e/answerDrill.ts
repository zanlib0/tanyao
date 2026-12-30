import { expect, type Page } from '@playwright/test';

/** Answers a round of a drill with buttons to the end, learning from each miss. */
export async function answerDrill(page: Page) {
  const button = page.getByRole('button', { name: 'Continue', exact: true });
  const left = page.getByRole('status');
  const known = new Map<string, string>();
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  for (;;) {
    const count = parseInt(await left.innerText());
    const asked = await page.locator('.drill__asked').innerHTML();
    const answer = known.get(asked);
    await (answer ? answers.getByText(answer, { exact: true }) : answers.first()).click();
    if (await button.isVisible()) {
      known.set(asked, await page.locator('[data-right]').innerText());
      await button.click();
    } else if (count === 1) {
      await expect(left).toHaveCount(0);
      return;
    } else {
      await expect(left).toHaveText(`${count - 1} left`);
    }
  }
}

/** Answers a round of a drill with typed numbers to the end, learning from each miss. */
export async function answerTyped(page: Page) {
  const button = page.getByRole('button', { name: 'Continue', exact: true });
  const left = page.getByRole('status');
  const fields = page.getByRole('textbox');
  const known = new Map<string, string[]>();
  for (;;) {
    const count = parseInt(await left.innerText());
    const asked = await page.locator('.typed__asked').innerHTML();
    const answer = known.get(asked);
    for (let field = 0, all = await fields.count(); field < all; field++) {
      await page.keyboard.type(answer?.[field] ?? '1');
      await page.keyboard.press('Enter');
    }
    if (answer) {
      if (count === 1) {
        await expect(left).toHaveCount(0);
        return;
      }
      await expect(left).toHaveText(`${count - 1} left`);
    } else {
      const said = await page.locator('.typed__correct').innerText();
      known.set(asked, [...said.matchAll(/([\d,]+)(?: fu)?, not/g)].map((match) => match[1]!.replaceAll(',', '')));
      await button.click();
    }
  }
}
