import fs from 'node:fs';
import path from 'node:path';

/**
 * 図のSVGの読み込み（サーバー側専用）。
 *
 * 読み込むのはリポジトリ内の自前の静的ファイルだけで、外部入力は一切混ざらない。
 * それでも念のため <script> と on* 属性が無いことをビルド時に検査し、
 * 見つかれば例外を投げてビルドを止める。
 */

const ASSETS_DIR = path.join(process.cwd(), 'public', 'assets');

export function diagramSvgPath(diagramId: string): string {
  return path.join(ASSETS_DIR, `${diagramId}-flow-ja.svg`);
}

export function loadDiagramSvg(diagramId: string): string {
  const file = diagramSvgPath(diagramId);
  if (!fs.existsSync(file)) {
    throw new Error(`図のSVGがありません: public/assets/${diagramId}-flow-ja.svg`);
  }
  const svg = fs.readFileSync(file, 'utf8');
  if (/<script[\s>]/i.test(svg) || /\son[a-z]+\s*=/i.test(svg)) {
    throw new Error(
      `図のSVGにスクリプトまたはイベントハンドラ属性が含まれています（${diagramId}）。インライン展開を中止します。`,
    );
  }
  return svg;
}

/** 現在のページに対応するノードへ is-active クラスを付ける */
export function markActiveNode(svg: string, activeSlug?: string): string {
  if (!activeSlug) return svg;
  return svg.replace(
    new RegExp(`(<a\\s[^>]*?)class="node-link"([^>]*?data-slug="${activeSlug}")`, 'g'),
    '$1class="node-link is-active"$2',
  );
}
