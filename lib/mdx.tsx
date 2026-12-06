import { compileMDX } from 'next-mdx-remote/rsc';
import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import rehypePrettyCode, { type Options as PrettyCodeOptions } from 'rehype-pretty-code';

import { EXAMPLE, EXAMPLE_IMAGE_SHAPE, EXAMPLE_LATENT_SHAPE } from '@/data/example-workflow';
import { CodeBlock } from '@/components/CodeFrame/CodeBlock';
import { ApiJson, CustomNodeDef } from '@/components/CodeFrame/CodeFrame';
import { NodeInterface } from '@/components/NodeInterface/NodeInterface';
import { Socket } from '@/components/SocketType/SocketType';
import { ExampleSettings } from '@/components/Example/ExampleSettings';
import { Level, LevelNav } from '@/components/LevelTabs/Level';
import { Callout, IllustrativeValues, Misconception, VersionNote } from '@/components/mdx/Callout';

/**
 * MDX のコンパイルと、記事から使えるコンポーネントの登録。
 *
 * 記事側は import 文を書かずに <InterfaceTable /> などを直接使える。
 * コンパイルはビルド時（RSC）に行われるため、静的出力と両立する。
 */

const prettyCodeOptions: PrettyCodeOptions = {
  // 2テーマを出力し、CSS変数で切り替える（ダークモードの後付けに対応するため）
  theme: { light: 'github-light', dark: 'github-dark' },
  keepBackground: false,
  defaultLang: 'text',
};

/** サイト内リンクは next/link、外部リンクは新しいタブで開く */
function Anchor({ href = '', children, ...rest }: React.ComponentPropsWithoutRef<'a'>) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  if (href.startsWith('#')) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  );
}

/** 表は狭い画面ではみ出さないよう、常に横スクロール枠で包む */
function Table(props: React.ComponentPropsWithoutRef<'table'>) {
  return (
    // 横スクロールする領域はキーボードでもスクロールできる必要がある（tabIndex）
    <div
      className="table-scroll"
      tabIndex={0}
      role="group"
      aria-label="表（横にスクロールできます）"
    >
      <table {...props} />
    </div>
  );
}

export const mdxComponents: MDXComponents = {
  a: Anchor,
  pre: CodeBlock,
  table: Table,
  // 記事から使える部品
  Level,
  LevelNav,
  NodeInterface,
  Socket,
  ExampleSettings,
  ApiJson,
  CustomNodeDef,
  Callout,
  Misconception,
  VersionNote,
  IllustrativeValues,
};

export async function renderMdx(source: string) {
  const { content } = await compileMDX({
    source,
    components: mdxComponents,
    options: {
      parseFrontmatter: false,
      /**
       * 記事本文（MDX）から参照できる定数。
       * 共通作例の値を散文にもコード例にも書き写さずに済ませるために公開する。
       * 例: {EXAMPLE.seed}、{EXAMPLE_LATENT_SHAPE}
       */
      scope: {
        EXAMPLE: { ...EXAMPLE },
        EXAMPLE_LATENT_SHAPE,
        EXAMPLE_IMAGE_SHAPE,
      },
      /**
       * next-mdx-remote v6 は既定で MDX 内の JS 式（`<Level n={1} />` のような
       * 属性値を含む）をすべて除去する。これは外部から投稿された MDX を描画する
       * 用途向けの保護で、本サイトの記事はリポジトリ内の自前コンテンツなので無効化する。
       * 危険な構文（eval / require / constructor 参照など）を弾く blockDangerousJS は
       * 既定の有効のまま残す。
       */
      blockJS: false,
      mdxOptions: {
        remarkPlugins: [remarkGfm, remarkMath],
        rehypePlugins: [
          rehypeSlug,
          [rehypePrettyCode, prettyCodeOptions],
          [rehypeKatex, { strict: false }],
        ],
      },
    },
  });
  return content;
}
