import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ALL_ROUTES, TOPIC_SLUGS } from './routes';

/**
 * アクセシビリティ検査。
 * 図のブロックが支援技術から個別のリンクとして扱えることを重視している
 * （<img> や role="img" にすると、図全体が1つの画像として扱われてしまう）。
 */

for (const route of ALL_ROUTES) {
  test(`${route} に重大なアクセシビリティ違反がない`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState('load');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const serious = results.violations.filter(
      (violation) => violation.impact === 'critical' || violation.impact === 'serious',
    );

    expect(
      serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}箇所)`),
      '重大なアクセシビリティ違反',
    ).toEqual([]);
  });
}

test('本文へのスキップリンクがある', async ({ page }) => {
  await page.goto(`/topics/${TOPIC_SLUGS[0]}`);
  const skip = page.getByRole('link', { name: '本文へスキップ' });
  await expect(skip).toHaveAttribute('href', '#content');
  await expect(page.locator('#content')).toHaveCount(1);
});
