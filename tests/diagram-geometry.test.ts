import { describe, expect, it } from 'vitest';
import { runCheck } from '../scripts/check-diagrams.mjs';

/**
 * 図の幾何（矢じりの軸・箱の間隔・向かい合う矢印・箱の貫通など）を
 * makezu スキルの検査スクリプトで確かめる。prebuild の check-diagrams と同じ検査。
 */
describe('図の幾何（makezu）', () => {
  it('すべての図が makezu の検査をエラーなしで通る', () => {
    const { ok, output } = runCheck();
    expect(ok, output).toBe(true);
  }, 60_000);
});
