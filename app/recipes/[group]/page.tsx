import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { SideNav } from "@/components/layout/SideNav";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { InlineDiagram } from "@/components/Diagram/InlineDiagram";
import { getDiagramMeta } from "@/data/diagrams";
import { RECIPE_GROUPS, getRecipeGroup } from "@/data/recipe-groups";
import { getTopic } from "@/lib/content";

import styles from "./page.module.css";

type PageProps = { params: Promise<{ group: string }> };

/** 応用の地図の 4 つの枠ごとに、ワークフロー図のページを作る */
export function generateStaticParams() {
  return RECIPE_GROUPS.map((group) => ({ group: group.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { group: slug } = await params;
  const group = getRecipeGroup(slug);
  if (!group) return {};
  return {
    title: `${group.title}：ワークフロー図`,
    description: group.lead,
  };
}

export default async function RecipeGroupPage({ params }: PageProps) {
  const { group: slug } = await params;
  const group = getRecipeGroup(slug);
  if (!group) notFound();

  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs
        items={[
          { label: "ホーム", href: "/" },
          { label: "応用の地図", href: "/recipes" },
          { label: group.title },
        ]}
      />
      <h1>{group.title}：ワークフロー図</h1>
      <p className={styles.lead}>{group.lead}</p>
      <p className={styles.lead}>
        図は<strong>基本ワークフローの 7 ノードを灰色</strong>
        で描き、このテクニックで
        <strong>足すノードを色の枠</strong>
        で示しています。黄色の欄は、基本ワークフローから値を変えるウィジェットです。
        色の枠のノードをクリックすると解説へ進みます。
      </p>

      <nav className={styles.groups} aria-label="応用の地図の枠">
        <ul>
          {RECIPE_GROUPS.map((item) => (
            <li key={item.slug}>
              <Link
                href={`/recipes/${item.slug}`}
                data-section={item.section}
                aria-current={item.slug === group.slug ? "page" : undefined}
              >
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {group.diagrams.length > 1 ? (
        <ul className={styles.contents} aria-label="このページの図">
          {group.diagrams.map((entry) => (
            <li key={entry.diagramId}>
              <a href={`#${entry.diagramId}`}>
                {getDiagramMeta(entry.diagramId)?.title}
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      {group.diagrams.map((entry) => {
        const meta = getDiagramMeta(entry.diagramId);
        const topic = getTopic(entry.topic);
        if (!meta)
          throw new Error(`図が登録されていません: ${entry.diagramId}`);
        return (
          <section
            key={entry.diagramId}
            id={entry.diagramId}
            className={styles.section}
          >
            <h2>{meta.title}</h2>
            <InlineDiagram
              diagramId={entry.diagramId}
              caption={meta.description}
            />
            <h3 className={styles.pointsTitle}>
              基本ワークフローから変えるところ
            </h3>
            <ul className={styles.points}>
              {entry.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            {topic ? (
              <p className={styles.more}>
                <Link href={`/topics/${topic.slug}`}>
                  {topic.title}の解説を読む
                </Link>
              </p>
            ) : null}
          </section>
        );
      })}

      {group.more ? (
        <section className={styles.section} aria-labelledby="more-heading">
          <h2 id="more-heading">ほかの系統も見る</h2>
          <p className={styles.points}>
            {group.more.text}
            <Link href={group.more.href}>{group.more.label}へ</Link>
          </p>
        </section>
      ) : null}

      <p className={styles.back}>
        <Link href="/recipes">応用の地図へ戻る</Link>
      </p>
    </AppShell>
  );
}
