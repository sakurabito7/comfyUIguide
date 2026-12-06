import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { SideNav } from '@/components/layout/SideNav';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Callout } from '@/components/mdx/Callout';
import { Socket } from '@/components/SocketType/SocketType';
import { getPublishedTopics } from '@/lib/content';
import { parseSocket } from '@/data/socket-types';
import { SOCKET_GROUP_LABELS, SOCKET_TYPES, type SocketGroup } from '@/data/socket-types';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'データ型の一覧',
  description:
    'ComfyUI のソケットの型（MODEL・CLIP・VAE・CONDITIONING・LATENT・IMAGE・MASK など）が何を運び、どのノードが作ってどのノードが受け取るか。',
};

const GROUP_ORDER: SocketGroup[] = ['model', 'data', 'sampling', 'primitive'];

/** 既定のワークフロー（基本ワークフローの図）の 9 本のリンク */
const DEFAULT_LINKS: { from: string; output: string; to: string; input: string; type: string }[] = [
  { from: 'Load Checkpoint', output: 'MODEL', to: 'KSampler', input: 'model', type: 'MODEL' },
  { from: 'Load Checkpoint', output: 'CLIP', to: 'CLIP Text Encode（ポジティブ）', input: 'clip', type: 'CLIP' },
  { from: 'Load Checkpoint', output: 'CLIP', to: 'CLIP Text Encode（ネガティブ）', input: 'clip', type: 'CLIP' },
  { from: 'Load Checkpoint', output: 'VAE', to: 'VAE Decode', input: 'vae', type: 'VAE' },
  { from: 'CLIP Text Encode（ポジティブ）', output: 'CONDITIONING', to: 'KSampler', input: 'positive', type: 'CONDITIONING' },
  { from: 'CLIP Text Encode（ネガティブ）', output: 'CONDITIONING', to: 'KSampler', input: 'negative', type: 'CONDITIONING' },
  { from: 'Empty Latent Image', output: 'LATENT', to: 'KSampler', input: 'latent_image', type: 'LATENT' },
  { from: 'KSampler', output: 'LATENT', to: 'VAE Decode', input: 'samples', type: 'LATENT' },
  { from: 'VAE Decode', output: 'IMAGE', to: 'Save Image', input: 'images', type: 'IMAGE' },
];

type TopicLink = { slug: string; title: string };

/** 型 → その型を作る記事・受け取る記事（ノード記事の Front Matter から集める） */
function collectTopicsByType() {
  const makes = new Map<string, TopicLink[]>();
  const takes = new Map<string, TopicLink[]>();
  const push = (map: Map<string, TopicLink[]>, type: string, link: TopicLink) => {
    const list = map.get(type) ?? [];
    if (!list.some((item) => item.slug === link.slug)) list.push(link);
    map.set(type, list);
  };
  for (const topic of getPublishedTopics()) {
    const link = { slug: topic.slug, title: topic.title };
    for (const socket of topic.outputs) push(makes, parseSocket(socket).type, link);
    for (const socket of topic.inputs) push(takes, parseSocket(socket).type, link);
  }
  return { makes, takes };
}

function TopicLinks({ items }: { items: TopicLink[] | undefined }) {
  if (!items || items.length === 0) return <>—</>;
  return (
    <>
      {items.map((item, index) => (
        <span key={item.slug}>
          {index > 0 ? '、' : null}
          <Link href={`/topics/${item.slug}`}>{item.title}</Link>
        </span>
      ))}
    </>
  );
}

export default function TypesPage() {
  const { makes, takes } = collectTopicsByType();
  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs items={[{ label: 'ホーム', href: '/' }, { label: 'データ型の一覧' }]} />
      <h1>データ型の一覧</h1>
      <p className={styles.lead}>
        ノードの左右にある丸（ソケット）には型があり、<strong>同じ型どうしでしかつなげません</strong>。
        線の色は型ごとに決まっているので、色を見れば何が流れているか分かります。
        組み合わせに迷ったら、「いま手元にある出力の型」と「つなぎたい入力の型」を比べるのが近道です。
      </p>

      <Callout kind="note" title="色について">
        <p>
          このサイトでは、白地で読みやすいように少し濃くした色を使っています。
          「本体での色」は ComfyUI の既定パレットでのリンク色の目安で、テーマを変えると変わります。
          確かめられていない型は「—」にしています。
        </p>
      </Callout>

      <section className={styles.group} aria-labelledby="default-links">
        <h2 id="default-links">既定のワークフローを流れる型</h2>
        <p>
          ComfyUI を開いたときの既定のワークフローには、9 本のリンクがあります。
          どの線も、出力と入力の型が同じです。型が違う出力と入力は、線でつなげません。
        </p>
        <div className="table-scroll" tabIndex={0} role="group" aria-label="既定のワークフローのリンク一覧（表。横にスクロールできます）">
          <table>
            <thead>
              <tr>
                <th scope="col">出力するノード</th>
                <th scope="col">型</th>
                <th scope="col">受け取るノード（入力名）</th>
              </tr>
            </thead>
            <tbody>
              {DEFAULT_LINKS.map((link) => (
                <tr key={`${link.from}-${link.to}-${link.input}`}>
                  <td>{link.from}</td>
                  <td>
                    <Socket type={link.type} />
                  </td>
                  <td>
                    {link.to}（<code>{link.input}</code>）
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {GROUP_ORDER.map((group) => {
        const types = SOCKET_TYPES.filter((type) => type.group === group);
        return (
          <section key={group} className={styles.group} aria-labelledby={`group-${group}`}>
            <h2 id={`group-${group}`}>{SOCKET_GROUP_LABELS[group]}</h2>
            <ul className={styles.cards}>
              {types.map((type) => (
                <li
                  key={type.id}
                  id={`type-${type.id.toLowerCase()}`}
                  className={styles.card}
                  style={{ '--sock-stroke': type.stroke, '--sock-fill': type.fill } as CSSProperties}
                >
                  <h3 className={styles.cardTitle}>
                    <span className={styles.dot} aria-hidden="true" />
                    <code className={styles.typeId}>{type.id}</code>
                    <span className={styles.label}>{type.label}</span>
                  </h3>
                  <p className={styles.meaning}>{type.meaning}</p>
                  <dl className={styles.facts}>
                    <dt>主に作るノード</dt>
                    <dd>{type.producedBy.join('、')}</dd>
                    <dt>主に受け取るノード</dt>
                    <dd>{type.consumedBy.join('、')}</dd>
                    <dt>作るノードの記事</dt>
                    <dd>
                      <TopicLinks items={makes.get(type.id)} />
                    </dd>
                    <dt>受け取るノードの記事</dt>
                    <dd>
                      <TopicLinks items={takes.get(type.id)} />
                    </dd>
                    <dt>中身（Python 側）</dt>
                    <dd>
                      <code>{type.runtime}</code>
                    </dd>
                    <dt>本体での色</dt>
                    <dd>
                      {type.uiColor ? (
                        <>
                          <span
                            className={styles.swatch}
                            style={{ background: type.uiColor }}
                            aria-hidden="true"
                          />
                          <code>{type.uiColor}</code>
                        </>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </dl>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </AppShell>
  );
}
