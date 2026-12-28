import { expect, test } from '@playwright/test';

const SITE = 'https://tanyao.zanlib.dev';
const TITLE = 'Tanyao: a riichi mahjong trainer';
const DESCRIPTION = 'Learn to play riichi mahjong with a real set, from your first tile to a whole game.';

// What a site making a preview reads: the page as sent, with no JavaScript run.
test.use({ javaScriptEnabled: false });

test('a link to any page has a large picture card with a title and a description', async ({ page, request }) => {
  await page.goto('./riichi');
  const tag = async (key: string) => {
    const found = page.locator(`meta[property="${key}"], meta[name="${key}"]`);
    await expect(found, key).toHaveCount(1);
    return (await found.getAttribute('content'))!;
  };

  expect(await tag('og:type')).toBe('website');
  expect(await tag('twitter:card')).toBe('summary_large_image');
  for (const prefix of ['og', 'twitter']) {
    expect(await tag(`${prefix}:title`)).toBe(TITLE);
    expect(await tag(`${prefix}:description`)).toBe(DESCRIPTION);
    expect(await tag(`${prefix}:image:alt`)).toContain('All Simples');
  }
  await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);

  const address = await tag('og:image');
  expect(address).toBe(`${SITE}/preview-card.png`);
  expect(await tag('twitter:image')).toBe(address);
  expect(await tag('og:image:type')).toBe('image/png');

  // The same file in this build. A PNG's width and height open its first chunk.
  const picture = await request.get(new URL(address).pathname);
  expect(picture.headers()['content-type']).toBe('image/png');
  const bytes = await picture.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  expect([await tag('og:image:width'), await tag('og:image:height')]).toEqual(['1200', '630']);
});
