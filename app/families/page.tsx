import type { Metadata } from "next";
import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { SideNav } from "@/components/layout/SideNav";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import {
  FAMILY_CHECKED,
  FAMILY_KINDS,
  getFamilies,
  getFamilyChildren,
  type ModelFamily,
} from "@/data/model-families";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "系統別ワークフロー",
  description:
    "SD1.5・SDXL・SD3.5・FLUX・Qwen-Image などの画像モデルと、Wan・Hunyuan Video などの動画モデルの代表的なワークフローを、系統ごとの図で見比べます。",
};

function FamilyItem({ family }: { family: ModelFamily }) {
  const children = getFamilyChildren(family.slug);
  return (
    <li>
      <Link href={`/families/${family.slug}`} className={styles.itemLink}>
        <span className={styles.itemName}>{family.name}</span>
        <span className={styles.itemSummary}>{family.summary}</span>
      </Link>
      {children.length > 0 ? (
        <ul className={styles.children}>
          {children.map((child) => (
            <FamilyItem key={child.slug} family={child} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** 親を持たない系統を並べ、group が同じものは 1 つの見出しの下にまとめる */
function groupTopLevel(
  families: ModelFamily[],
): (ModelFamily | { group: string; families: ModelFamily[] })[] {
  const result: (ModelFamily | { group: string; families: ModelFamily[] })[] =
    [];
  for (const family of families.filter((item) => !item.parent)) {
    if (!family.group) {
      result.push(family);
      continue;
    }
    const last = result.at(-1);
    if (last && "families" in last && last.group === family.group)
      last.families.push(family);
    else result.push({ group: family.group, families: [family] });
  }
  return result;
}

export default function FamiliesPage() {
  return (
    <AppShell nav={<SideNav />} wide>
      <Breadcrumbs
        items={[
          { label: "ホーム", href: "/" },
          { label: "系統別ワークフロー" },
        ]}
      />
      <h1>系統別ワークフロー</h1>
      <p className={styles.lead}>
        モデルの系統ごとに、代表的なワークフローを図にしました。どの系統も
        <strong>
          MODEL・CONDITIONING・LATENT の 3 本が
          KSampler（またはその仲間）に集まる
        </strong>
        形は同じで、違うのは「ファイルの読み方」「条件の作り方」「白紙の潜在画像の作り方」と
        KSampler の設定です。
      </p>
      <p className={styles.lead}>
        図は基本ワークフロー（SDXL の txt2img）と同じノードを
        <strong>灰色</strong>で、 その系統で使うノードを<strong>色の枠</strong>
        で描いています。
        <strong>黄色の欄</strong>
        は基本ワークフローから値を変えるウィジェットです。ノードをクリックすると解説へ進みます。
      </p>

      {FAMILY_KINDS.map((kind) => (
        <section
          key={kind.id}
          className={styles.kind}
          aria-labelledby={`kind-${kind.id}`}
        >
          <h2 id={`kind-${kind.id}`}>{kind.title}</h2>
          <p className={styles.kindLead}>{kind.lead}</p>
          <ul className={styles.tree}>
            {groupTopLevel(getFamilies(kind.id)).map((entry) =>
              "families" in entry ? (
                <li key={entry.group}>
                  <span className={styles.groupName}>{entry.group}</span>
                  <ul className={styles.children}>
                    {entry.families.map((family) => (
                      <FamilyItem key={family.slug} family={family} />
                    ))}
                  </ul>
                </li>
              ) : (
                <FamilyItem key={entry.slug} family={entry} />
              ),
            )}
          </ul>
        </section>
      ))}

      <section className={styles.kind} aria-labelledby="compare-heading">
        <h2 id="compare-heading">系統の見比べ</h2>
        <p className={styles.kindLead}>
          ワークフローの形を決める 4
          つの点を並べました。表は横にスクロールできます。
        </p>
        <div
          className="table-scroll prose"
          tabIndex={0}
          role="region"
          aria-label="系統の見比べ表（横にスクロールできます）"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">系統</th>
                <th scope="col">モデルの読み方</th>
                <th scope="col">条件（テキスト）</th>
                <th scope="col">白紙の潜在画像</th>
                <th scope="col">サンプラーの目安</th>
              </tr>
            </thead>
            <tbody>
              {getFamilies().map((family) => (
                <tr key={family.slug}>
                  <th scope="row">
                    <Link href={`/families/${family.slug}`}>{family.name}</Link>
                  </th>
                  <td>{family.compare.loader}</td>
                  <td>{family.compare.text}</td>
                  <td>{family.compare.latent}</td>
                  <td>{family.compare.sampler}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className={styles.note}>
        ファイル名や推奨値は、ComfyUI の公式テンプレートと各モデルの配布ページ（
        {FAMILY_CHECKED}時点）に合わせています。
        新しい版が出ると変わることがあるので、使う前に配布ページも確かめてください。
        ファイルの置き場所は
        <Link href="/topics/model-folders">モデルフォルダの解説</Link>、
        系統の違いの考え方は
        <Link href="/topics/model-families">モデル系統の解説</Link>にあります。
      </p>
    </AppShell>
  );
}
