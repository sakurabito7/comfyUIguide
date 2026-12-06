import type { Topic, TopicSummary } from '@/lib/content';
import { DIFFICULTY_LABELS, KIND_LABELS, SECTION_CATEGORY, SECTION_LABELS } from '@/lib/schema';
import { PrerequisiteList } from '@/components/ReadingProgress/PrerequisiteList';
import { SocketChip } from '@/components/SocketType/SocketType';
import styles from './TopicHeader.module.css';

/**
 * 詳細ページのヘッダー。
 * 表示する値はすべて Front Matter 由来なので、記事ごとに書式がぶれない。
 */
export function TopicHeader({
  topic,
  prerequisites,
}: {
  topic: Topic;
  prerequisites: TopicSummary[];
}) {
  // ノード記事は日本語名と英語名が同じことが多い（KSampler など）。同じ文字を2回並べない
  const showEnglish = topic.englishTitle !== topic.title;
  const showNodeClass = Boolean(topic.nodeClass) && topic.nodeClass !== topic.englishTitle;
  return (
    <header className={styles.header}>
      <div className={styles.badges}>
        <span className="section-badge" data-category={SECTION_CATEGORY[topic.section]}>
          {SECTION_LABELS[topic.section]}
        </span>
        <span className={styles.meta}>種類: {KIND_LABELS[topic.kind]}</span>
        <span className={styles.meta}>難易度: {DIFFICULTY_LABELS[topic.level]}</span>
        <span className={styles.meta}>推定学習時間: 約{topic.estimatedMinutes}分</span>
      </div>

      <h1 className={styles.title}>
        {topic.title}
        {showEnglish || showNodeClass ? (
          <span className={styles.english}>
            {showEnglish ? topic.englishTitle : null}
            {showNodeClass ? (
              <>
                {showEnglish ? ' ' : null}
                <span className={styles.nodeClass}>（内部名 <code>{topic.nodeClass}</code>）</span>
              </>
            ) : null}
          </span>
        ) : null}
      </h1>

      <p className={styles.summary}>
        <span className={styles.summaryLabel}>30秒で分かる要約</span>
        {topic.summary}
      </p>

      {topic.inputs.length > 0 || topic.outputs.length > 0 ? (
        <div className={styles.shapes} aria-label="入力と出力のデータ型">
          {topic.inputs.map((socket) => (
            <SocketChip key={`in-${socket}`} declaration={socket} direction="input" />
          ))}
          {topic.outputs.map((socket) => (
            <SocketChip key={`out-${socket}`} declaration={socket} direction="output" />
          ))}
        </div>
      ) : null}

      <div className={styles.prerequisites}>
        <p className={styles.prerequisitesLabel}>前提知識</p>
        <PrerequisiteList topics={prerequisites} />
      </div>
    </header>
  );
}
