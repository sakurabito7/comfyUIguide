import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { SideNav } from "@/components/layout/SideNav";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { InlineDiagram } from "@/components/Diagram/InlineDiagram";
import { getDiagramMeta } from "@/data/diagrams";
import {
  FAMILY_KINDS,
  getFamilies,
  getFamily,
  getFamilyChildren,
} from "@/data/model-families";
import { getTopic } from "@/lib/content";

import styles from "../page.module.css";

type PageProps = { params: Promise<{ slug: string }> };

/** 「SDXL のワークフロー」。名前が全角の括弧で終わるときは空白を入れない */
function workflowTitle(name: string): string {
  return name.endsWith("）")
    ? `${name}のワークフロー`
    : `${name} のワークフロー`;
}

/** 系統ごとに /families/{slug} のページを作る */
export function generateStaticParams() {
  return getFamilies().map((family) => ({ slug: family.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const family = getFamily(slug);
  if (!family) return {};
  return {
    title: workflowTitle(family.name),
    description: family.summary,
  };
}

export default async function FamilyPage({ params }: PageProps) {
  const { slug } = await params;
  const family = getFamily(slug);
  if (!family) notFound();

  const meta = getDiagramMeta(family.diagramId);
  if (!meta) throw new Error(`図が登録されていません: ${family.diagramId}`);
  const parent = family.parent ? getFamily(family.parent) : undefined;
  const children = getFamilyChildren(family.slug);
  const kind = FAMILY_KINDS.find((item) => item.id === family.kind);

  // 前後の系統（一覧と同じ並び）
  const all = getFamilies();
  const index = all.findIndex((item) => item.slug === family.slug);
  const previous = index > 0 ? all[index - 1] : null;
  const next = index < all.length - 1 ? all[index + 1] : null;

  const topics = family.topics
    .map((topicSlug) => getTopic(topicSlug))
    .filter((topic): topic is NonNullable<typeof topic> => Boolean(topic));

  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs
        items={[
          { label: "ホーム", href: "/" },
          { label: "系統別ワークフロー", href: "/families" },
          ...(parent
            ? [{ label: parent.name, href: `/families/${parent.slug}` }]
            : []),
          { label: family.name },
        ]}
      />
      <p className={styles.kicker}>{kind?.title}</p>
      <h1>{workflowTitle(family.name)}</h1>
      <p className={styles.lead}>{family.intro}</p>

      <dl className={styles.facts}>
        {family.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      <section className={styles.block} aria-labelledby="diagram-heading">
        <h2 id="diagram-heading">{meta.title}</h2>
        <InlineDiagram
          diagramId={family.diagramId}
          caption={meta.description}
        />
        <h3 className={styles.subTitle}>基本ワークフローから変えるところ</h3>
        <ul className={styles.points}>
          {family.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="files-heading">
        <h2 id="files-heading">必要なファイル</h2>
        <div
          className="table-scroll prose"
          tabIndex={0}
          role="region"
          aria-label="必要なファイルの表（横にスクロールできます）"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">ファイル（例）</th>
                <th scope="col">置き場所</th>
                <th scope="col">読むノード</th>
              </tr>
            </thead>
            <tbody>
              {family.files.map((file) => (
                <tr key={file.file}>
                  <td>
                    <code>{file.file}</code>
                  </td>
                  <td>
                    <code>{file.folder}</code>
                  </td>
                  <td>{file.node}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="settings-heading">
        <h2 id="settings-heading">設定の目安</h2>
        <div
          className="table-scroll prose"
          tabIndex={0}
          role="region"
          aria-label="設定の目安の表（横にスクロールできます）"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">項目</th>
                <th scope="col">値</th>
                <th scope="col">メモ</th>
              </tr>
            </thead>
            <tbody>
              {family.settings.map((setting) => (
                <tr key={setting.name}>
                  <th scope="row">{setting.name}</th>
                  <td>{setting.value}</td>
                  <td>{setting.note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {family.tips.length > 0 ? (
          <>
            <h3 className={styles.subTitle}>つまずきやすいところ</h3>
            <ul className={styles.points}>
              {family.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {children.length > 0 ? (
        <section className={styles.block} aria-labelledby="children-heading">
          <h2 id="children-heading">{family.name} から派生したモデル</h2>
          <p className={styles.kindLead}>
            ワークフローの形は {family.name}{" "}
            と同じで、プロンプトの書き方と設定の目安が変わります。
          </p>
          <ul className={styles.tree}>
            {children.map((child) => (
              <li key={child.slug}>
                <Link
                  href={`/families/${child.slug}`}
                  className={styles.itemLink}
                >
                  <span className={styles.itemName}>{child.name}</span>
                  <span className={styles.itemSummary}>{child.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {topics.length > 0 ? (
        <section className={styles.block} aria-labelledby="topics-heading">
          <h2 id="topics-heading">関係する解説</h2>
          <ul className={styles.points}>
            {topics.map((topic) => (
              <li key={topic.slug}>
                <Link href={`/topics/${topic.slug}`}>{topic.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={styles.block} aria-labelledby="sources-heading">
        <h2 id="sources-heading">配布元と参考</h2>
        <ul className={styles.points}>
          {family.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
                <span className="visually-hidden">（新しいタブで開く）</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <nav className={styles.pager} aria-label="系統の移動">
        {previous ? (
          <Link href={`/families/${previous.slug}`} data-dir="prev">
            <span className={styles.pagerLabel}>← 前の系統</span>
            <span>{previous.name}</span>
          </Link>
        ) : (
          <span />
        )}
        <Link href="/families" className={styles.pagerIndex}>
          系統の一覧へ
        </Link>
        {next ? (
          <Link href={`/families/${next.slug}`} data-dir="next">
            <span className={styles.pagerLabel}>次の系統 →</span>
            <span>{next.name}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </AppShell>
  );
}
