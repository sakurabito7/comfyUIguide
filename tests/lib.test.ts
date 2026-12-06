import { describe, expect, it } from 'vitest';

import { extractToc } from '@/lib/toc';
import { parseSocket } from '@/data/socket-types';
import { SECTIONS as SCHEMA_SECTIONS } from '@/lib/schema';
import { collectPrerequisiteChain, detectCycles, invertEdges } from '@/lib/graph';
import { SECTIONS as SCRIPT_SECTIONS, parseDiagram } from '../scripts/extract-diagram-nodes.mjs';

describe('目次の抽出', () => {
  it('h2 と h3 を拾い、rehype-slug と同じ id を付ける', () => {
    const toc = extractToc('## 何をする機能か\n\n本文\n\n### 内訳\n\n#### 対象外\n');
    expect(toc).toEqual([
      { depth: 2, text: '何をする機能か', id: '何をする機能か' },
      { depth: 3, text: '内訳', id: '内訳' },
    ]);
  });

  it('コードフェンス内の # 行は見出しとして拾わない', () => {
    const toc = extractToc('## 見出し\n\n```python\n## これはコメント\n```\n\n## 次の見出し\n');
    expect(toc.map((t) => t.text)).toEqual(['見出し', '次の見出し']);
  });

  it('同名の見出しには連番付きの id が振られる', () => {
    const toc = extractToc('## 数式\n\n## 数式\n');
    expect(toc.map((t) => t.id)).toEqual(['数式', '数式-1']);
  });

  it('強調やインラインコードの記号を落とす', () => {
    const toc = extractToc('## `logits` と **確率**\n');
    expect(toc[0].text).toBe('logits と 確率');
  });
});

describe('ソケット宣言の解析', () => {
  it('名前付きの宣言を名前と型に分ける', () => {
    expect(parseSocket('latent_image: LATENT')).toEqual({ name: 'latent_image', type: 'LATENT' });
  });

  it('型だけの宣言は名前を null にする', () => {
    expect(parseSocket('IMAGE')).toEqual({ name: null, type: 'IMAGE' });
  });
});

describe('区分の語彙', () => {
  it('抽出スクリプトの data-section 許可値が lib/schema.ts の SECTIONS と一致する', () => {
    expect([...SCRIPT_SECTIONS].sort()).toEqual([...SCHEMA_SECTIONS].sort());
  });
});

describe('前提知識グラフ', () => {
  it('推移的な前提を依存の浅い順に集める', () => {
    const edges = new Map([
      ['c', ['b']],
      ['b', ['a']],
      ['a', []],
    ]);
    expect(collectPrerequisiteChain('c', edges)).toEqual(['a', 'b']);
  });

  it('循環があっても無限ループしない', () => {
    const edges = new Map([
      ['a', ['b']],
      ['b', ['a']],
    ]);
    expect(collectPrerequisiteChain('a', edges)).toEqual(['b']);
  });

  it('逆辺を作れる', () => {
    const edges = new Map([
      ['b', ['a']],
      ['c', ['a']],
    ]);
    expect(invertEdges(edges).get('a')).toEqual(['b', 'c']);
  });

  it('同じ閉路を重複して報告しない', () => {
    const edges = new Map([
      ['a', ['b']],
      ['b', ['a']],
    ]);
    expect(detectCycles(edges).length).toBe(1);
  });
});

describe('全体図SVGの解析', () => {
  const baseSvg = (anchor: string) =>
    `<svg viewBox="0 0 100 100">${anchor}</svg>`;
  const anchor = (attrs: string) =>
    `<a ${attrs}><rect class="node" x="1" y="2" width="3" height="4" rx="5"/>` +
    `<text class="node-title">題</text><text class="node-sub">副題</text></a>`;

  it('必須属性がそろったノードを抽出する', () => {
    const svg = baseSvg(
      anchor(
        'class="node-link" href="/topics/ksampler" aria-label="KSamplerの詳細" ' +
          'data-node-id="basics-ksampler" data-slug="ksampler" data-section="sampler" data-flow-order="1"',
      ),
    );
    const parsed = parseDiagram(svg, 'basics');
    expect(parsed.id).toBe('basics');
    expect(parsed.nodes).toHaveLength(1);
    expect(parsed.nodes[0]).toMatchObject({
      diagramId: 'basics',
      nodeId: 'basics-ksampler',
      kind: 'topic',
      slug: 'ksampler',
      diagramRef: null,
      section: 'sampler',
      flowOrder: 1,
      title: '題',
      subtitle: '副題',
      bbox: { x: 1, y: 2, width: 3, height: 4, rx: 5 },
    });
  });

  it('別の図へ降りるノードを抽出する', () => {
    const svg = baseSvg(
      anchor(
        'class="node-link" href="/sampling" aria-label="KSamplerの中身を開く" ' +
          'data-node-id="basics-ksampler" data-diagram="sampling" ' +
          'data-section="sampler" data-flow-order="1"',
      ),
    );
    const parsed = parseDiagram(svg, 'basics');
    expect(parsed.nodes[0]).toMatchObject({
      diagramId: 'basics',
      kind: 'diagram',
      slug: null,
      diagramRef: 'sampling',
      href: '/sampling',
      section: 'sampler',
    });
  });

  it('data-slug と data-diagram の両方があればエラーにする', () => {
    const svg = baseSvg(
      anchor(
        'href="/topics/ksampler" data-node-id="x" data-slug="ksampler" data-diagram="sampling" ' +
          'data-section="sampler" data-flow-order="1"',
      ),
    );
    expect(() => parseDiagram(svg)).toThrow(/どちらか一方/);
  });

  it('data-slug も data-diagram も無ければエラーにする', () => {
    const svg = baseSvg(
      anchor('href="/topics/ksampler" data-node-id="x" data-section="sampler" data-flow-order="1"'),
    );
    expect(() => parseDiagram(svg)).toThrow(/どちらか一方/);
  });

  it('各カテゴリの区分を data-section として使える', () => {
    for (const section of ['graph', 'loader', 'noise', 'change-latent']) {
      const svg = baseSvg(
        anchor(
          `href="/topics/ksampler" data-node-id="x" data-slug="ksampler" ` +
            `data-section="${section}" data-flow-order="1"`,
        ),
      );
      expect(parseDiagram(svg).nodes[0].section).toBe(section);
    }
  });

  it('href と data-slug が食い違う場合はエラーにする', () => {
    const svg = baseSvg(
      anchor(
        'href="/topics/other" data-node-id="x" data-slug="ksampler" ' +
          'data-section="sampler" data-flow-order="1"',
      ),
    );
    expect(() => parseDiagram(svg)).toThrow(/\/topics\/\{slug\}/);
  });

  it('古い相対パス形式のリンクはエラーにする', () => {
    const svg = baseSvg(
      anchor(
        'href="../topics/ksampler.html" data-node-id="x" data-slug="ksampler" ' +
          'data-section="sampler" data-flow-order="1"',
      ),
    );
    expect(() => parseDiagram(svg)).toThrow();
  });

  it('必須の data 属性が欠けていればエラーにする', () => {
    const svg = baseSvg(anchor('href="/topics/ksampler" data-slug="ksampler"'));
    expect(() => parseDiagram(svg)).toThrow(/必須属性/);
  });

  it('flowOrder が重複していればエラーにする', () => {
    const svg = baseSvg(
      anchor(
        'href="/topics/ksampler" data-node-id="a" data-slug="ksampler" ' +
          'data-section="sampler" data-flow-order="1"',
      ) +
        anchor(
          'href="/topics/ksampler" data-node-id="b" data-slug="ksampler" ' +
            'data-section="sampler" data-flow-order="1"',
        ),
    );
    expect(() => parseDiagram(svg)).toThrow(/重複/);
  });
});
