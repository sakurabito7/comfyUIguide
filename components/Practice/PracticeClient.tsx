'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';

import { NODE_DEFS, NODE_GROUP_LABELS, getNodeDef, type NodeDef, type WidgetDef } from '@/data/nodes';
import { getSocketType } from '@/data/socket-types';
import {
  TASKS,
  addNode,
  canConnect,
  connect,
  disconnect,
  linkInto,
  nodeLabel,
  queue,
  removeNode,
  setWidget,
  toApiJson,
  type Graph,
  type GraphNode,
  type QueueResult,
} from '@/lib/practice';
import { GraphCanvas } from './GraphCanvas';
import styles from './PracticeClient.module.css';

type Selected = { node: string; slot: number } | null;
type Message = { kind: 'ok' | 'error' | 'info'; text: string };

const GROUPS = Object.keys(NODE_GROUP_LABELS) as NodeDef['group'][];
const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮', '⑯', '⑰', '⑱', '⑲', '⑳'];

function socketStyle(type: string): CSSProperties {
  const socket = getSocketType(type);
  return {
    '--sock-stroke': socket?.stroke ?? '#52647c',
    '--sock-fill': socket?.fill ?? '#e6edf6',
  } as CSSProperties;
}

function circled(index: number): string {
  return CIRCLED[index] ?? `(${index + 1})`;
}

export function PracticeClient() {
  const [taskId, setTaskId] = useState(TASKS[0].id);
  const task = TASKS.find((item) => item.id === taskId) ?? TASKS[0];
  const [graph, setGraph] = useState<Graph>(() => task.start());
  const [selected, setSelected] = useState<Selected>(null);
  const [message, setMessage] = useState<Message>({
    kind: 'info',
    text: '左の一覧からノードを追加し、出力（右側の丸）から入力（左側の丸）へドラッグするか、順にクリックしてつなぎます。',
  });
  const [result, setResult] = useState<QueueResult | null>(null);
  const [copied, setCopied] = useState(false);
  // 課題を始め直すたびに増やし、キャンバスの箱の位置を並べ直す
  const [layoutKey, setLayoutKey] = useState(0);

  const checks = useMemo(() => task.checks(graph), [task, graph]);
  const allDone = checks.every((check) => check.done);
  const apiJson = useMemo(() => JSON.stringify(toApiJson(graph), null, 2), [graph]);

  // グラフが変わったら、前回の実行結果は古くなるので消す
  const update = useCallback((next: Graph) => {
    setGraph(next);
    setResult(null);
    setCopied(false);
  }, []);

  const startTask = (id: string) => {
    const next = TASKS.find((item) => item.id === id) ?? TASKS[0];
    setTaskId(next.id);
    update(next.start());
    setLayoutKey((key) => key + 1);
    setSelected(null);
    setMessage({ kind: 'info', text: `課題「${next.title}」を始めました。${next.goal}` });
  };

  const selectedType = selected
    ? getNodeDef(graph.nodes.find((n) => n.id === selected.node)!.classType).outputs[selected.slot]?.type
    : null;

  // Esc で選択を取り消す
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onOutput = (node: string, slot: number) => {
    if (selected && selected.node === node && selected.slot === slot) {
      setSelected(null);
      setMessage({ kind: 'info', text: '選択を取り消しました。' });
      return;
    }
    setSelected({ node, slot });
    const output = getNodeDef(graph.nodes.find((n) => n.id === node)!.classType).outputs[slot];
    setMessage({
      kind: 'info',
      text: `${nodeLabel(graph, node)} の ${output.name}（${output.type}）を選びました。つなぎたい入力をクリックしてください（Esc で取り消し）。`,
    });
  };

  const onInput = (to: string, input: string) => {
    if (!selected) {
      setMessage({ kind: 'info', text: '先に、つなぎたい出力（右側の丸）をクリックしてください。' });
      return;
    }
    const check = canConnect(graph, selected.node, selected.slot, to, input);
    if (!check.ok) {
      setMessage({ kind: 'error', text: check.reason });
      return;
    }
    update(connect(graph, selected.node, selected.slot, to, input));
    const replacedText = check.replaced
      ? `（それまでの ${nodeLabel(graph, check.replaced.from)} からの線は外れました。入力には線を 1 本しかつなげません）`
      : '';
    setMessage({
      kind: 'ok',
      text: `${nodeLabel(graph, selected.node)} → ${nodeLabel(graph, to)} の ${input} をつなぎました。${replacedText}`,
    });
    setSelected(null);
  };

  const onAdd = (classType: string) => {
    const next = addNode(graph, classType);
    update(next);
    const added = next.nodes[next.nodes.length - 1];
    setMessage({ kind: 'ok', text: `${nodeLabel(next, added.id)} を追加しました。` });
  };

  const onRemove = (id: string) => {
    const label = nodeLabel(graph, id);
    update(removeNode(graph, id));
    if (selected?.node === id) setSelected(null);
    setMessage({ kind: 'info', text: `${label} を削除しました（つながっていた線も消えます）。` });
  };

  const onDisconnect = (to: string, input: string) => {
    update(disconnect(graph, to, input));
    setMessage({ kind: 'info', text: `${nodeLabel(graph, to)} の ${input} の線を外しました。` });
  };

  const onQueue = () => {
    const next = queue(graph);
    setResult(next);
    setMessage(
      next.ok
        ? { kind: 'ok', text: `実行できます。${next.order.length} 個のノードが順に実行されます。` }
        : { kind: 'error', text: `実行できません。問題が ${next.issues.length} 件あります。` },
    );
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(apiJson);
      setCopied(true);
    } catch {
      setMessage({ kind: 'error', text: 'コピーできませんでした。JSON を選択してコピーしてください。' });
    }
  };

  const orderIndex = new Map((result?.order ?? []).map((id, index) => [id, index]));
  const sortedNodes = [...graph.nodes].sort((a, b) => Number(a.id) - Number(b.id));

  return (
    <div className={styles.wrapper}>
      {/* 課題 */}
      <section className={styles.tasks} aria-labelledby="task-heading">
        <h2 id="task-heading" className={styles.panelTitle}>
          課題
        </h2>
        <div className={styles.taskButtons} role="group" aria-label="課題を選ぶ">
          {TASKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.taskButton}
              aria-pressed={item.id === taskId}
              onClick={() => startTask(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>
        <div className={styles.taskBody}>
          <p className={styles.goal}>
            {task.goal}{' '}
            <Link href={`/topics/${task.slug}`}>関係する記事</Link>
          </p>
          <ul className={styles.checks} aria-label="達成の条件">
            {checks.map((check) => (
              <li key={check.label} data-done={check.done}>
                <span className={styles.checkMark} aria-hidden="true">
                  {check.done ? '✓' : '・'}
                </span>
                <span>
                  {check.label}
                  <span className="visually-hidden">{check.done ? '（できています）' : '（まだです）'}</span>
                </span>
              </li>
            ))}
          </ul>
          {allDone ? <p className={styles.clear}>課題を達成しました。ほかの課題も試してみてください。</p> : null}
          <button type="button" className={styles.resetButton} onClick={() => startTask(task.id)}>
            この課題を最初からやり直す
          </button>
        </div>
      </section>

      <p className={styles.message} data-kind={message.kind} role="status" aria-live="polite">
        {message.text}
      </p>

      <div className={styles.workspace}>
        {/* ノードの追加 */}
        <section className={styles.palette} aria-labelledby="palette-heading">
          <h2 id="palette-heading" className={styles.panelTitle}>
            ノードを追加
          </h2>
          {GROUPS.map((group) => (
            <div key={group} className={styles.paletteGroup}>
              <h3 className={styles.paletteGroupTitle}>{NODE_GROUP_LABELS[group]}</h3>
              <ul>
                {NODE_DEFS.filter((def) => def.group === group).map((def) => (
                  <li key={def.classType}>
                    <button
                      type="button"
                      className={styles.addButton}
                      onClick={() => onAdd(def.classType)}
                    >
                      <span className={styles.addTitle}>
                        <span aria-hidden="true">＋ </span>
                        {def.title}
                        <span className="visually-hidden"> を追加</span>
                      </span>
                      <span className={styles.addDesc}>{def.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* グラフ */}
        <section className={styles.graph} aria-labelledby="graph-heading">
          <h2 id="graph-heading" className={styles.panelTitle}>
            ワークフロー（{graph.nodes.length} ノード・{graph.links.length} 本の線）
          </h2>
          <GraphCanvas
            key={layoutKey}
            graph={graph}
            selected={selected}
            orderIndex={orderIndex}
            skipped={result?.skipped ?? []}
            issueNodes={new Set((result?.issues ?? []).flatMap((issue) => (issue.nodeId ? [issue.nodeId] : [])))}
            onOutput={onOutput}
            onInput={onInput}
          />
          <h3 className={styles.listTitle}>ノードの一覧（設定の変更・キーボードでの接続）</h3>
          {sortedNodes.length === 0 ? (
            <p className={styles.empty}>まだノードがありません。左の一覧から追加してください。</p>
          ) : (
            <ul className={styles.nodes}>
              {sortedNodes.map((node) => (
                <NodeCard
                  key={node.id}
                  graph={graph}
                  node={node}
                  selected={selected}
                  selectedType={selectedType ?? null}
                  order={orderIndex.get(node.id)}
                  skipped={result?.skipped.includes(node.id) ?? false}
                  hasIssue={result?.issues.some((issue) => issue.nodeId === node.id) ?? false}
                  onOutput={onOutput}
                  onInput={onInput}
                  onDisconnect={onDisconnect}
                  onRemove={onRemove}
                  onWidget={(name, value) => update(setWidget(graph, node.id, name, value))}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 実行 */}
      <section className={styles.run} aria-labelledby="run-heading">
        <h2 id="run-heading" className={styles.panelTitle}>
          実行（Queue）
        </h2>
        <p className={styles.hint}>
          画像は作りません。ComfyUI と同じく、出力ノードから線を逆にたどって、どのノードがどの順で実行されるかを確かめます。
        </p>
        <button type="button" className={styles.runButton} onClick={onQueue}>
          実行する
        </button>

        {result ? (
          <div className={styles.result}>
            {result.issues.length > 0 ? (
              <>
                <h3 className={styles.resultTitle} data-kind="error">
                  実行できません
                </h3>
                <ul className={styles.issues}>
                  {result.issues.map((issue, index) => (
                    <li key={`${issue.nodeId}-${index}`}>{issue.message}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h3 className={styles.resultTitle} data-kind="ok">
                  実行の順番
                </h3>
                <ol className={styles.order}>
                  {result.order.map((id, index) => (
                    <li key={id}>
                      <span className={styles.orderNo} aria-hidden="true">
                        {circled(index)}
                      </span>
                      {nodeLabel(graph, id)}
                    </li>
                  ))}
                </ol>
              </>
            )}
            {result.skipped.length > 0 && result.order.length > 0 ? (
              <p className={styles.skipped}>
                実行されないノード：{result.skipped.map((id) => nodeLabel(graph, id)).join('、')}
                （どの出力ノードにもつながっていないため）
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* API 形式 */}
      <section className={styles.api} aria-labelledby="api-heading">
        <div className={styles.apiHeader}>
          <h2 id="api-heading" className={styles.panelTitle}>
            API 形式の JSON
          </h2>
          <button type="button" className={styles.copyButton} onClick={onCopy}>
            {copied ? 'コピーしました' : 'コピー'}
          </button>
        </div>
        <p className={styles.hint}>
          いまのグラフを、メニューの「書き出し（API）」と同じ形にしたものです。
          <code>[&quot;4&quot;, 0]</code> は「ノード 4 の 0 番目の出力」を表します。
        </p>
        <pre className={styles.json} tabIndex={0} aria-label="API 形式の JSON">
          <code>{apiJson}</code>
        </pre>
      </section>
    </div>
  );
}

function NodeCard({
  graph,
  node,
  selected,
  selectedType,
  order,
  skipped,
  hasIssue,
  onOutput,
  onInput,
  onDisconnect,
  onRemove,
  onWidget,
}: {
  graph: Graph;
  node: GraphNode;
  selected: Selected;
  selectedType: string | null;
  order: number | undefined;
  skipped: boolean;
  hasIssue: boolean;
  onOutput: (node: string, slot: number) => void;
  onInput: (node: string, input: string) => void;
  onDisconnect: (node: string, input: string) => void;
  onRemove: (node: string) => void;
  onWidget: (name: string, value: string | number) => void;
}) {
  const def = getNodeDef(node.classType);
  const titleId = `node-${node.id}-title`;
  return (
    <li
      className={styles.node}
      aria-labelledby={titleId}
      data-skipped={skipped}
      data-issue={hasIssue}
      data-output={def.isOutput ?? false}
    >
      <div className={styles.nodeHeader}>
        <h3 id={titleId} className={styles.nodeTitle}>
          {order !== undefined ? (
            <span className={styles.orderBadge} aria-label={`実行順 ${order + 1} 番目`}>
              {circled(order)}
            </span>
          ) : null}
          <span className={styles.nodeId}>#{node.id}</span> {def.title}
        </h3>
        <div className={styles.nodeActions}>
          {def.slug ? (
            <Link href={`/topics/${def.slug}`} className={styles.nodeLink}>
              解説
            </Link>
          ) : null}
          <button
            type="button"
            className={styles.removeButton}
            onClick={() => onRemove(node.id)}
            aria-label={`#${node.id} ${def.title} を削除`}
          >
            削除
          </button>
        </div>
      </div>
      {def.isOutput ? <p className={styles.outputNote}>出力ノード（実行はここから逆にたどります）</p> : null}

      <div className={styles.sockets}>
        <div className={styles.inputs}>
          {def.inputs.map((input) => {
            const link = linkInto(graph, node.id, input.name);
            const compatible = selectedType !== null && selectedType === input.type && selected?.node !== node.id;
            return (
              <div key={input.name} className={styles.inputRow}>
                <button
                  type="button"
                  className={styles.socket}
                  style={socketStyle(input.type)}
                  data-side="input"
                  data-compatible={compatible}
                  onClick={() => onInput(node.id, input.name)}
                  aria-label={`入力 ${input.name}（${input.type}）${link ? `。${nodeLabel(graph, link.from)} からつながっています` : '。未接続'}`}
                >
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.socketName}>{input.name}</span>
                  <span className={styles.socketType}>{input.type}</span>
                  {input.optional ? <span className={styles.optional}>省略可</span> : null}
                </button>
                {link ? (
                  <span className={styles.source}>
                    ← {nodeLabel(graph, link.from)}・{getNodeDef(graph.nodes.find((n) => n.id === link.from)!.classType).outputs[link.slot].name}
                    <button
                      type="button"
                      className={styles.unlinkButton}
                      onClick={() => onDisconnect(node.id, input.name)}
                      aria-label={`#${node.id} の ${input.name} の線を外す`}
                    >
                      外す
                    </button>
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className={styles.outputs}>
          {def.outputs.map((output, slot) => {
            const isSelected = selected?.node === node.id && selected.slot === slot;
            return (
              <button
                key={output.name}
                type="button"
                className={styles.socket}
                style={socketStyle(output.type)}
                data-side="output"
                aria-pressed={isSelected}
                onClick={() => onOutput(node.id, slot)}
                aria-label={`出力 ${slot}: ${output.name}（${output.type}）を選ぶ`}
              >
                <span className={styles.socketName}>
                  <span className={styles.slot}>{slot}</span> {output.name}
                </span>
                <span className={styles.dot} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      {def.widgets.length > 0 ? (
        <div className={styles.widgets}>
          {def.widgets.map((widget) => (
            <WidgetField
              key={widget.name}
              nodeId={node.id}
              widget={widget}
              value={node.widgets[widget.name] ?? widget.default}
              onChange={(value) => onWidget(widget.name, value)}
            />
          ))}
        </div>
      ) : null}
    </li>
  );
}

function WidgetField({
  nodeId,
  widget,
  value,
  onChange,
}: {
  nodeId: string;
  widget: WidgetDef;
  value: string | number;
  onChange: (value: string | number) => void;
}) {
  const id = `w-${nodeId}-${widget.name}`;
  return (
    <div className={styles.widget}>
      <label htmlFor={id} className={styles.widgetLabel}>
        {widget.name}
      </label>
      {widget.kind === 'select' ? (
        <select id={id} className={styles.widgetInput} value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {widget.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : widget.kind === 'number' ? (
        <input
          id={id}
          className={styles.widgetInput}
          type="number"
          value={value}
          min={widget.min}
          max={widget.max}
          step={widget.step}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      ) : (
        <input id={id} className={styles.widgetInput} type="text" value={String(value)} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
