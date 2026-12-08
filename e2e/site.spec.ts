import { expect, test, type Page } from '@playwright/test';
import { ALL_ROUTES, STATIC_ROUTES } from './routes';

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
  });
  expect(
    overflow.scrollWidth,
    `横スクロールが発生している (scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth})`,
  ).toBeLessThanOrEqual(overflow.clientWidth + 1);
}

test.describe('主要ページ', () => {
  for (const route of STATIC_ROUTES) {
    test(`${route} が表示され、見出しがある`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
    });
  }

  test('トップから基本ワークフローへ進める', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: '基本ワークフローから始める' }).click();
    await expect(page).toHaveURL(/\/basics$/);
  });

  test('データ型のチップから一覧の該当箇所へ移動できる', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href="/types#type-latent"]').first().click();
    await expect(page).toHaveURL(/\/types#type-latent$/);
    await expect(page.locator('#type-latent')).toBeVisible();
  });
});

test.describe('解説ページ', () => {
  test('ノードとリンクの記事に3段階の深掘りがある', async ({ page }) => {
    await page.goto('/topics/node-and-link');
    await expect(page.getByRole('heading', { level: 1, name: /ノードとリンク/ })).toBeVisible();
    await expect(page.locator('#level-1')).toBeVisible();
    await expect(page.locator('#level-2')).toBeVisible();
    // Level 3 は折りたたみ。#level-3 で開く
    await page.goto('/topics/node-and-link#level-3');
    await expect(page.getByText('InvertImageExample').first()).toBeVisible();
  });
});

test.describe('レスポンシブ', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} が横にはみ出さない`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('load');
      await expectNoHorizontalOverflow(page);
    });
  }

  test('スマートフォン幅では左ナビが折りたたまれる', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'モバイル幅のみの確認');

    await page.goto('/topics/node-and-link');
    const navToggle = page.getByRole('button', { name: 'カテゴリから探す' });
    await expect(navToggle).toBeVisible();
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false');
    await navToggle.click();
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'カテゴリナビゲーション' })).toBeVisible();
  });
});

test.describe('外部リソース非依存', () => {
  test('外部への通信を遮断しても主要ページが表示される', async ({ page }) => {
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      const isLocal = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
      return isLocal ? route.continue() : route.abort();
    });
    for (const route of ['/', '/types', '/topics/node-and-link']) {
      await page.goto(route);
      await expect(page.locator('h1')).toBeVisible();
    }
  });
});

test.describe('検索と絞り込み', () => {
  test('キーワードで記事を探せる', async ({ page }) => {
    await page.goto('/topics');
    await page.getByRole('searchbox').fill('リンク');
    await expect(page.getByRole('link', { name: /ノードとリンク/ }).first()).toBeVisible();
  });
});

test.describe('接続練習', () => {
  test('線をつなぎ、型の合わない線は理由つきで断られる', async ({ page }) => {
    await page.goto('/practice');
    const status = page.getByRole('status');

    await page.getByRole('button', { name: /^Load Checkpoint を追加/ }).click();
    await page.getByRole('button', { name: /^KSampler を追加/ }).click();
    await expect(status).toContainText('を追加しました');

    // MODEL → model はつながる
    await page.getByRole('button', { name: /^出力 0: MODEL/ }).click();
    await page.getByRole('button', { name: /^入力 model（MODEL）/ }).click();
    await expect(status).toContainText('つなぎました');
    await expect(page.getByRole('button', { name: /^入力 model（MODEL）。.*からつながっています/ })).toBeVisible();

    // CLIP → model は型が違うので断られる
    await page.getByRole('button', { name: /^出力 1: CLIP/ }).click();
    await page.getByRole('button', { name: /^入力 model（MODEL）/ }).click();
    await expect(status).toContainText('つなげません');

    // 出力ノードがないので実行できない
    await page.getByRole('button', { name: '実行する' }).click();
    await expect(page.getByRole('heading', { name: '実行できません' })).toBeVisible();

    // API 形式の JSON に、つないだ線が [ノード ID, スロット] で入る
    await expect(page.locator('pre[aria-label="API 形式の JSON"]')).toContainText('"model": [');
  });

  test('キャンバスで出力の丸から入力の丸へドラッグすると線がつながり、箱も動かせる', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'マウスでのドラッグはデスクトップ幅で確かめる');
    await page.goto('/practice');
    await page.getByRole('button', { name: /^Load Checkpoint を追加/ }).click();
    await page.getByRole('button', { name: /^KSampler を追加/ }).click();
    const canvas = page.locator('svg[aria-label^="ワークフローの図"]');
    await expect(canvas).toHaveAttribute('aria-label', /ノード 2 個、線 0 本/);

    // 追加した箱は縦に積まれる。#1 の MODEL（右の丸）から #2 の model（左の丸）へドラッグする
    const output = canvas.locator('[data-side="output"][data-node="1"][data-slot="0"] circle').first();
    const input = canvas.locator('[data-side="input"][data-node="2"][data-input="model"] circle').first();
    await output.scrollIntoViewIfNeeded();
    const from = (await output.boundingBox())!;
    const to = (await input.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByRole('status')).toContainText('つなぎました');
    await expect(canvas).toHaveAttribute('aria-label', /線 1 本/);

    // 箱の見出しをドラッグすると位置が変わる
    const box = canvas.locator('[data-node-id="2"]');
    const before = await box.getAttribute('transform');
    const head = (await box.locator('text').first().boundingBox())!;
    await page.mouse.move(head.x + 4, head.y + 4);
    await page.mouse.down();
    await page.mouse.move(head.x + 120, head.y + 60, { steps: 8 });
    await page.mouse.up();
    await expect(box).not.toHaveAttribute('transform', before!);
  });

  test('大きなワークフローも右側まで見られる（全体表示・背景のドラッグ）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'マウスでのドラッグはデスクトップ幅で確かめる');
    await page.goto('/practice');
    await page.getByRole('button', { name: /img2img に変える/ }).click();
    const view = page.getByRole('group', { name: /^ワークフローのキャンバス/ });
    const canvas = view.locator('svg');
    await page.getByRole('button', { name: '自動で並べる' }).click();

    // 等倍では右側がはみ出すが、キャンバスは縮まずにスクロールできる
    await page.getByRole('button', { name: /押すと等倍に戻す/ }).click();
    await expect(canvas).toHaveAttribute('width', /\d+/);
    const size = await view.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    expect(size.sw).toBeGreaterThan(size.cw);
    const svgWidth = Number(await canvas.getAttribute('width'));
    expect((await canvas.boundingBox())!.width).toBeCloseTo(svgWidth, 0);

    // 何も無いところを左へドラッグすると、右側が見えてくる
    await view.evaluate((el) => el.scrollTo(0, 0));
    await view.scrollIntoViewIfNeeded();
    const rect = (await view.boundingBox())!;
    const y = rect.y + rect.height - 20;
    await page.mouse.move(rect.x + rect.width - 30, y);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width - 330, y, { steps: 6 });
    await page.mouse.up();
    expect(await view.evaluate((el) => el.scrollLeft)).toBeGreaterThan(200);

    // 全体を表示すると縮小して、左上から表示し直す
    await page.getByRole('button', { name: '全体を表示' }).click();
    await expect(page.getByRole('button', { name: /押すと等倍に戻す/ })).not.toHaveText(/^100%/);
    expect(await view.evaluate((el) => el.scrollLeft)).toBe(0);
  });
});
