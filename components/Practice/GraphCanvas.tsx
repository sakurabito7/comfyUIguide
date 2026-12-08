'use client';

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

import { getNodeDef } from '@/data/nodes';
import { getSocketType } from '@/data/socket-types';
import { linkInto, type Graph } from '@/lib/practice';
import styles from './GraphCanvas.module.css';

/**
 * 接続練習のキャンバス。ComfyUI の画面と同じく、ノードを箱で、線をデータ型の色の曲線で描く。
 *
 * - 箱はドラッグで自由に動かせる（位置はこの部品の中だけで持ち、グラフのデータには入れない）
 * - 何も無いところをドラッグすると画面が動く。縮小・拡大・全体表示もできる
 * - 出力の丸から入力の丸へドラッグするか、2 つを順にクリックすると線をつなげる
 * - キーボードと読み上げでは、下のノード一覧で同じ操作ができる（ここはマウス・タッチ向けの補助）
 */

type Point = { x: number; y: number };
type Positions = Record<string, Point>;
type Selected = { node: string; slot: number } | null;

const W = 250; // 箱の幅
const HEADER = 32; // 見出しの高さ
const ROW = 24; // ソケット 1 行の高さ
const PAD = 8; // 箱の下の余白
const GAP_X = 80; // 列のあいだ
const GAP_Y = 28; // 箱のあいだ
const MARGIN = 24; // キャンバスの端との余白
const EXTRA = 240; // 箱をさらに右・下へ動かせるよう、キャンバスに足す余白
const MIN_SCALE = 0.4;
const MAX_SCALE = 1.5;
const EDGE = 40; // ドラッグ中、枠の端からこの幅に入ると自動でスクロールする

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(value * 100) / 100));
}

function nodeHeight(classType: string): number {
  const def = getNodeDef(classType);
  return HEADER + Math.max(1, def.inputs.length, def.outputs.length) * ROW + PAD;
}

function inputPoint(pos: Point, index: number): Point {
  return { x: pos.x, y: pos.y + HEADER + index * ROW + ROW / 2 };
}

function outputPoint(pos: Point, slot: number): Point {
  return { x: pos.x + W, y: pos.y + HEADER + slot * ROW + ROW / 2 };
}

function curve(a: Point, b: Point): string {
  const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
  return `M${a.x} ${a.y} C${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

function strokeOf(type: string): string {
  return getSocketType(type)?.stroke ?? '#52647c';
}

function fillOf(type: string): string {
  return getSocketType(type)?.fill ?? '#e6edf6';
}

/**
 * 線の向きに沿って左から右へ並べる。
 * 列 = 上流からの最長の段数。同じ列の中は、つながっている上流の箱の高さの平均で並べる。
 */
export function autoLayout(graph: Graph): Positions {
  const layer = new Map<string, number>();
  const visiting = new Set<string>();
  const depth = (id: string): number => {
    const known = layer.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const incoming = graph.links.filter((link) => link.to === id);
    const value = incoming.length === 0 ? 0 : Math.max(...incoming.map((link) => depth(link.from) + 1));
    visiting.delete(id);
    layer.set(id, value);
    return value;
  };
  const sorted = [...graph.nodes].sort((a, b) => Number(a.id) - Number(b.id));
  sorted.forEach((node) => depth(node.id));

  const positions: Positions = {};
  const maxLayer = Math.max(0, ...layer.values());
  for (let column = 0; column <= maxLayer; column += 1) {
    const nodes = sorted.filter((node) => layer.get(node.id) === column);
    const centerOfSources = (id: string) => {
      const ys = graph.links
        .filter((link) => link.to === id && positions[link.from])
        .map((link) => positions[link.from].y);
      return ys.length === 0 ? Number.POSITIVE_INFINITY : ys.reduce((sum, y) => sum + y, 0) / ys.length;
    };
    nodes.sort((a, b) => centerOfSources(a.id) - centerOfSources(b.id) || Number(a.id) - Number(b.id));
    let y = MARGIN;
    for (const node of nodes) {
      positions[node.id] = { x: MARGIN + column * (W + GAP_X), y };
      y += nodeHeight(node.classType) + GAP_Y;
    }
  }
  return positions;
}

export function GraphCanvas({
  graph,
  selected,
  orderIndex,
  skipped,
  issueNodes,
  onOutput,
  onInput,
}: {
  graph: Graph;
  selected: Selected;
  orderIndex: Map<string, number>;
  skipped: string[];
  issueNodes: Set<string>;
  onOutput: (node: string, slot: number) => void;
  onInput: (node: string, input: string) => void;
}) {
  const [positions, setPositions] = useState<Positions>(() => autoLayout(graph));
  // 後から触った箱を上に重ねる（配列の後ろほど手前）
  const [stack, setStack] = useState<string[]>([]);
  const [pointer, setPointer] = useState<Point | null>(null);
  const [scale, setScale] = useState(1);
  const [panning, setPanning] = useState(false);
  const drag = useRef<
    | { kind: 'node'; id: string; dx: number; dy: number }
    | { kind: 'link'; from: string; slot: number }
    | { kind: 'pan'; x: number; y: number; left: number; top: number }
    | null
  >(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 位置の無い箱（あとから追加したもの）は、いちばん下の箱の下に置く
  const placed: Positions = {};
  let bottom = MARGIN - GAP_Y;
  for (const node of graph.nodes) {
    const pos = positions[node.id];
    if (pos) bottom = Math.max(bottom, pos.y + nodeHeight(node.classType));
  }
  const added: string[] = [];
  for (const node of [...graph.nodes].sort((a, b) => Number(a.id) - Number(b.id))) {
    if (positions[node.id]) {
      placed[node.id] = positions[node.id];
    } else {
      placed[node.id] = { x: MARGIN, y: bottom + GAP_Y };
      bottom += GAP_Y + nodeHeight(node.classType);
      added.push(node.id);
    }
  }

  // 新しい箱の位置を確定し、消えた箱の位置を捨てる。新しい箱が見えるようにスクロールする
  const addedKey = added.join(',');
  const nodeKey = graph.nodes.map((node) => node.id).join(',');
  useEffect(() => {
    const ids = new Set(nodeKey.split(',').filter(Boolean));
    setPositions((prev) => {
      const next: Positions = {};
      for (const [id, pos] of Object.entries(prev)) if (ids.has(id)) next[id] = pos;
      for (const id of addedKey.split(',').filter(Boolean)) next[id] = placed[id];
      return next;
    });
    const last = addedKey.split(',').filter(Boolean).pop();
    if (last && scrollRef.current) {
      const pos = placed[last];
      scrollRef.current.scrollTo({
        left: Math.max(0, (pos.x - MARGIN) * scaleRef.current),
        top: Math.max(0, (pos.y - MARGIN) * scaleRef.current),
        behavior: 'smooth',
      });
    }
    // placed は毎回作り直すので依存に入れない（addedKey が変わったときだけ確定すればよい）
  }, [addedKey, nodeKey]);

  let width = 0;
  let height = 0;
  for (const node of graph.nodes) {
    const pos = placed[node.id];
    width = Math.max(width, pos.x + W);
    height = Math.max(height, pos.y + nodeHeight(node.classType));
  }

  // 枠の中に全体が収まる倍率（大きくはしない）
  const fitScale = (positions: Positions): number => {
    const view = scrollRef.current;
    if (!view) return 1;
    let right = 0;
    let lower = 0;
    for (const node of graph.nodes) {
      const pos = positions[node.id] ?? placed[node.id];
      right = Math.max(right, pos.x + W);
      lower = Math.max(lower, pos.y + nodeHeight(node.classType));
    }
    const room = Math.min((view.clientWidth - 4) / (right + MARGIN), (view.clientHeight - 4) / (lower + MARGIN));
    // 小さくしすぎると文字が読めないので 60% までにとどめ、残りはドラッグやスクロールで見る
    return clampScale(Math.min(1, Math.max(0.6, room)));
  };

  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  // 倍率を変えても、枠の中の基準点（既定は中央）に見えていた場所がずれないようにする
  const zoomTo = (next: number, anchor?: { x: number; y: number }) => {
    const view = scrollRef.current;
    const value = clampScale(next);
    if (!view || value === scaleRef.current) return;
    const ax = anchor?.x ?? view.clientWidth / 2;
    const ay = anchor?.y ?? view.clientHeight / 2;
    const ratio = value / scaleRef.current;
    const left = (view.scrollLeft + ax) * ratio - ax;
    const top = (view.scrollTop + ay) * ratio - ay;
    scaleRef.current = value;
    setScale(value);
    requestAnimationFrame(() => view.scrollTo({ left, top }));
  };

  // 最初に表示したとき、右や下が切れるなら全体が見える大きさにする
  useLayoutEffect(() => {
    setScale(fitScale(positions));
    // 最初の 1 回だけ
  }, []);

  // Ctrl（Mac は ⌘）＋ホイールで拡大・縮小する。ページのズームを止めるため passive にしない
  useEffect(() => {
    const view = scrollRef.current;
    if (!view) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = view.getBoundingClientRect();
      zoomTo(scaleRef.current * (event.deltaY < 0 ? 1.1 : 1 / 1.1), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    view.addEventListener('wheel', onWheel, { passive: false });
    return () => view.removeEventListener('wheel', onWheel);
  });

  const toLocal = (event: ReactPointerEvent): Point => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  };

  // 箱や線を引いている途中で枠の端に近づいたら、その向きへスクロールする
  const scrollNearEdge = (event: ReactPointerEvent) => {
    const view = scrollRef.current;
    if (!view) return;
    const rect = view.getBoundingClientRect();
    const step = (near: number, far: number) => (near < EDGE ? -16 : far < EDGE ? 16 : 0);
    const dx = step(event.clientX - rect.left, rect.right - event.clientX);
    const dy = step(event.clientY - rect.top, rect.bottom - event.clientY);
    if (dx || dy) view.scrollBy(dx, dy);
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const target = event.target as Element;
    const socket = target.closest<SVGElement>('[data-socket]');
    if (socket) {
      event.preventDefault();
      const node = socket.dataset.node!;
      if (socket.dataset.side === 'output') {
        const slot = Number(socket.dataset.slot);
        const already = selected?.node === node && selected.slot === slot;
        onOutput(node, slot);
        if (!already) {
          drag.current = { kind: 'link', from: node, slot };
          svgRef.current!.setPointerCapture(event.pointerId);
          setPointer(toLocal(event));
        }
      } else {
        onInput(node, socket.dataset.input!);
      }
      return;
    }
    const box = target.closest<SVGElement>('[data-node-id]');
    if (box) {
      event.preventDefault();
      const id = box.dataset.nodeId!;
      const at = toLocal(event);
      drag.current = { kind: 'node', id, dx: at.x - placed[id].x, dy: at.y - placed[id].y };
      svgRef.current!.setPointerCapture(event.pointerId);
      setStack((prev) => [...prev.filter((item) => item !== id), id]);
      return;
    }
    // 何も無いところ：ドラッグで画面を動かす（タッチはブラウザのスクロールに任せる）
    if (event.pointerType === 'mouse' && scrollRef.current) {
      event.preventDefault();
      drag.current = {
        kind: 'pan',
        x: event.clientX,
        y: event.clientY,
        left: scrollRef.current.scrollLeft,
        top: scrollRef.current.scrollTop,
      };
      svgRef.current!.setPointerCapture(event.pointerId);
      setPanning(true);
    }
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const current = drag.current;
    if (!current) return;
    if (current.kind === 'pan') {
      scrollRef.current?.scrollTo({
        left: current.left - (event.clientX - current.x),
        top: current.top - (event.clientY - current.y),
      });
      return;
    }
    scrollNearEdge(event);
    const at = toLocal(event);
    if (current.kind === 'node') {
      setPositions((prev) => ({
        ...prev,
        [current.id]: { x: Math.max(0, Math.round(at.x - current.dx)), y: Math.max(0, Math.round(at.y - current.dy)) },
      }));
    } else {
      setPointer(at);
    }
  };

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const current = drag.current;
    drag.current = null;
    setPanning(false);
    if (svgRef.current?.hasPointerCapture(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId);
    if (current?.kind === 'link') {
      setPointer(null);
      const under = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<SVGElement>('[data-socket][data-side="input"]');
      if (under) onInput(under.dataset.node!, under.dataset.input!);
    }
  };

  // 並べ直したあと、右や下が切れるなら全体が見える大きさにする
  const arrange = () => {
    const next = autoLayout(graph);
    setPositions(next);
    const value = fitScale(next);
    scaleRef.current = value;
    setScale(value);
    scrollRef.current?.scrollTo({ left: 0, top: 0 });
  };

  const showAll = () => {
    const value = fitScale(positions);
    scaleRef.current = value;
    setScale(value);
    scrollRef.current?.scrollTo({ left: 0, top: 0 });
  };

  const selectedType = selected
    ? getNodeDef(graph.nodes.find((node) => node.id === selected.node)!.classType).outputs[selected.slot]?.type
    : null;
  const selectedPoint = selected && placed[selected.node] ? outputPoint(placed[selected.node], selected.slot) : null;

  const ordered = [...graph.nodes].sort((a, b) => {
    const rank = (id: string) => stack.indexOf(id);
    return rank(a.id) - rank(b.id) || Number(a.id) - Number(b.id);
  });

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <p className={styles.hint}>
          箱は見出しや本体をドラッグして動かせます。出力の丸（右）から入力の丸（左）へドラッグするとつながります。
          何も無いところをドラッグすると画面が動きます（Ctrl＋ホイールで拡大・縮小）。
        </p>
        <div className={styles.tools}>
          <div className={styles.zoom} role="group" aria-label="表示の大きさ">
            <button
              type="button"
              className={styles.toolButton}
              onClick={() => zoomTo(scale / 1.2)}
              disabled={graph.nodes.length === 0 || scale <= MIN_SCALE}
            >
              <span aria-hidden="true">−</span>
              <span className="visually-hidden">縮小</span>
            </button>
            <button
              type="button"
              className={styles.toolButton}
              onClick={() => zoomTo(1)}
              disabled={graph.nodes.length === 0}
            >
              {Math.round(scale * 100)}%<span className="visually-hidden">（押すと等倍に戻す）</span>
            </button>
            <button
              type="button"
              className={styles.toolButton}
              onClick={() => zoomTo(scale * 1.2)}
              disabled={graph.nodes.length === 0 || scale >= MAX_SCALE}
            >
              <span aria-hidden="true">＋</span>
              <span className="visually-hidden">拡大</span>
            </button>
          </div>
          <button type="button" className={styles.toolButton} onClick={showAll} disabled={graph.nodes.length === 0}>
            全体を表示
          </button>
          <button type="button" className={styles.arrangeButton} onClick={arrange} disabled={graph.nodes.length === 0}>
            自動で並べる
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className={styles.scroll}
        tabIndex={0}
        role="group"
        aria-label="ワークフローのキャンバス（横と縦にスクロールできます。キーボードでの操作は下のノード一覧で行えます）"
      >
        {graph.nodes.length === 0 ? (
          <p className={styles.empty}>ノードを追加すると、ここに箱が現れます。</p>
        ) : (
          <svg
            ref={svgRef}
            className={styles.svg}
            data-panning={panning}
            width={(width + EXTRA) * scale}
            height={(height + EXTRA / 2) * scale}
            role="img"
            aria-label={`ワークフローの図。ノード ${graph.nodes.length} 個、線 ${graph.links.length} 本`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <g transform={`scale(${scale})`}>
            {/* 線（箱の下に描く） */}
            <g className={styles.links}>
              {graph.links.map((link) => {
                const fromNode = graph.nodes.find((node) => node.id === link.from);
                const toNode = graph.nodes.find((node) => node.id === link.to);
                if (!fromNode || !toNode) return null;
                const inputIndex = getNodeDef(toNode.classType).inputs.findIndex((input) => input.name === link.input);
                const type = getNodeDef(fromNode.classType).outputs[link.slot]?.type ?? '';
                return (
                  <path
                    key={`${link.to}-${link.input}`}
                    d={curve(outputPoint(placed[link.from], link.slot), inputPoint(placed[link.to], inputIndex))}
                    stroke={strokeOf(type)}
                    className={styles.link}
                  />
                );
              })}
              {selectedPoint && pointer && selectedType ? (
                <path d={curve(selectedPoint, pointer)} stroke={strokeOf(selectedType)} className={styles.pending} />
              ) : null}
            </g>

            {ordered.map((node) => {
              const def = getNodeDef(node.classType);
              const pos = placed[node.id];
              const h = nodeHeight(node.classType);
              const order = orderIndex.get(node.id);
              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x} ${pos.y})`}
                  className={styles.node}
                  data-node-id={node.id}
                  data-output={def.isOutput ?? false}
                  data-skipped={skipped.includes(node.id)}
                  data-issue={issueNodes.has(node.id)}
                >
                  <rect className={styles.box} width={W} height={h} rx={8} />
                  <path className={styles.header} d={`M0 8 Q0 0 8 0 H${W - 8} Q${W} 0 ${W} 8 V${HEADER} H0 Z`} />
                  <text className={styles.title} x={10} y={21}>
                    <tspan className={styles.nodeId}>#{node.id}</tspan> {def.title}
                  </text>
                  {order !== undefined ? (
                    <g transform={`translate(${W - 18} 16)`}>
                      <circle r={10} className={styles.orderBadge} />
                      <text className={styles.orderText} y={4}>
                        {order + 1}
                      </text>
                    </g>
                  ) : null}

                  {def.inputs.map((input, index) => {
                    const y = HEADER + index * ROW + ROW / 2;
                    const linked = Boolean(linkInto(graph, node.id, input.name));
                    const compatible = selectedType === input.type && selected?.node !== node.id;
                    return (
                      <g
                        key={input.name}
                        data-socket=""
                        data-side="input"
                        data-node={node.id}
                        data-input={input.name}
                        data-compatible={compatible}
                        className={styles.socket}
                      >
                        <circle cx={0} cy={y} r={12} className={styles.hit} />
                        <circle
                          cx={0}
                          cy={y}
                          r={compatible ? 7 : 5.5}
                          stroke={strokeOf(input.type)}
                          fill={linked ? strokeOf(input.type) : fillOf(input.type)}
                          className={styles.dot}
                        />
                        <text x={12} y={y + 4} className={styles.socketName}>
                          {input.name}
                          {input.optional ? <tspan className={styles.optional}> （省略可）</tspan> : null}
                        </text>
                      </g>
                    );
                  })}

                  {def.outputs.map((output, slot) => {
                    const y = HEADER + slot * ROW + ROW / 2;
                    const isSelected = selected?.node === node.id && selected.slot === slot;
                    return (
                      <g
                        key={output.name}
                        data-socket=""
                        data-side="output"
                        data-node={node.id}
                        data-slot={slot}
                        data-selected={isSelected}
                        className={styles.socket}
                      >
                        <circle cx={W} cy={y} r={12} className={styles.hit} />
                        <circle
                          cx={W}
                          cy={y}
                          r={isSelected ? 7.5 : 5.5}
                          stroke={strokeOf(output.type)}
                          fill={strokeOf(output.type)}
                          className={styles.dot}
                        />
                        <text x={W - 12} y={y + 4} textAnchor="end" className={styles.socketName}>
                          {output.name}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
