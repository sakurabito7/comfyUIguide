/**
 * public/assets/*-flow-ja.svg を makezu スキルの検査スクリプトで検査する。
 *
 * 図は makezu スキルの規則（矢じりの手前の軸・箱の間隔・行きと帰りを別の辺へ・
 * 水平垂直のみ・CSS のスコープ・data-* 契約など）で作る。その規則を守っているかを
 * 座標から機械的に確かめるのが check_diagram.py で、エラーが1件でもあればビルドを止める。
 *
 * 検査スクリプトの場所:
 *   環境変数 MAKEZU_CHECKER があればそれを使い、なければ
 *   ~/.claude/skills/makezu/scripts/check_diagram.py を使う。
 */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = join(ROOT, 'public', 'assets');
const FILE_PATTERN = /^.+-flow-ja\.svg$/;

export function checkerPath() {
  return (
    process.env.MAKEZU_CHECKER ??
    join(homedir(), '.claude', 'skills', 'makezu', 'scripts', 'check_diagram.py')
  );
}

export function diagramFiles() {
  if (!existsSync(ASSETS_DIR)) return [];
  return readdirSync(ASSETS_DIR)
    .filter((file) => FILE_PATTERN.test(file))
    .sort()
    .map((file) => join(ASSETS_DIR, file));
}

/** 検査を実行し、{ ok, output } を返す。図が1枚も無ければ何もせず ok */
export function runCheck() {
  const files = diagramFiles();
  if (files.length === 0) return { ok: true, output: '図はまだありません（検査対象なし）', files };

  const checker = checkerPath();
  if (!existsSync(checker)) {
    return {
      ok: false,
      output: `makezu の検査スクリプトが見つかりません: ${checker}\n環境変数 MAKEZU_CHECKER で場所を指定してください。`,
      files,
    };
  }

  const python = process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, ['-I', checker, ...files], {
    encoding: 'utf8',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  });
  if (result.error) {
    return { ok: false, output: `Python を起動できません: ${result.error.message}`, files };
  }
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(), files };
}

function main() {
  const { ok, output, files } = runCheck();
  console.log(`[check-diagrams] 図 ${files.length} 枚\n${output}`);
  if (!ok) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
