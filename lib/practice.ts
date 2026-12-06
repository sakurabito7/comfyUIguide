/**
 * 接続練習（/practice）の判定ロジック。画面（components/Practice）から切り離した純粋な関数だけを置く。
 *
 *   canConnect   … 出力 → 入力の線を引けるか（型・自分自身・輪）を理由つきで判定する
 *   connect      … 線を引いたグラフを返す（入力に既に線があれば入れ替える。ComfyUI と同じ）
 *   queue        … 「実行」を押したときの検証と実行順。出力ノードから逆にたどる
 *   toApiJson    … API 形式の JSON（class_type と inputs）
 *   TASKS        … 4 つの課題と、その達成条件
 *
 * ComfyUI 本体の動きを単純化している点は、画面の注記（app/practice/page.tsx）に書く。
 */

import { getNodeDef, type NodeDef } from '@/data/nodes';
import { EXAMPLE } from '@/data/example-workflow';

export type GraphNode = {
  id: string;
  classType: string;
  widgets: Record<string, string | number>;
};

/** 入力側から見た線。to の入力に、from ノードの slot 番目の出力がつながっている */
export type GraphLink = {
  from: string;
  slot: number;
  to: string;
  input: string;
};

export type Graph = {
  nodes: GraphNode[];
  links: GraphLink[];
};

export const EMPTY_GRAPH: Graph = { nodes: [], links: [] };

// ---------------------------------------------------------------------------
// ノードの追加・削除
// ---------------------------------------------------------------------------

export function nextNodeId(graph: Graph): string {
  const max = graph.nodes.reduce((acc, node) => Math.max(acc, Number(node.id) || 0), 0);
  return String(max + 1);
}

export function createNode(classType: string, id: string): GraphNode {
  const def = getNodeDef(classType);
  return {
    id,
    classType,
    widgets: Object.fromEntries(def.widgets.map((widget) => [widget.name, widget.default])),
  };
}

export function addNode(graph: Graph, classType: string, id = nextNodeId(graph)): Graph {
  return { ...graph, nodes: [...graph.nodes, createNode(classType, id)] };
}

export function removeNode(graph: Graph, id: string): Graph {
  return {
    nodes: graph.nodes.filter((node) => node.id !== id),
    links: graph.links.filter((link) => link.from !== id && link.to !== id),
  };
}

export function setWidget(graph: Graph, id: string, name: string, value: string | number): Graph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) =>
      node.id === id ? { ...node, widgets: { ...node.widgets, [name]: value } } : node,
    ),
  };
}

export function findNode(graph: Graph, id: string): GraphNode | undefined {
  return graph.nodes.find((node) => node.id === id);
}

/** 画面や文章で使うノードの呼び名（例: 「#3 KSampler」） */
export function nodeLabel(graph: Graph, id: string): string {
  const node = findNode(graph, id);
  return node ? `#${id} ${getNodeDef(node.classType).title}` : `#${id}`;
}

// ---------------------------------------------------------------------------
// 線を引く
// ---------------------------------------------------------------------------

export type ConnectResult = { ok: true; replaced: GraphLink | null } | { ok: false; reason: string };

/** to から線を下流へたどって from に着くなら、from → to の線は輪になる */
function reaches(graph: Graph, start: string, goal: string): boolean {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === goal) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    for (const link of graph.links) if (link.from === current) stack.push(link.to);
  }
  return false;
}

export function canConnect(
  graph: Graph,
  from: string,
  slot: number,
  to: string,
  input: string,
): ConnectResult {
  const fromNode = findNode(graph, from);
  const toNode = findNode(graph, to);
  if (!fromNode || !toNode) return { ok: false, reason: 'ノードが見つかりません。' };

  const output = getNodeDef(fromNode.classType).outputs[slot];
  const inputDef = getNodeDef(toNode.classType).inputs.find((item) => item.name === input);
  if (!output || !inputDef) return { ok: false, reason: 'ソケットが見つかりません。' };

  if (output.type !== inputDef.type) {
    return {
      ok: false,
      reason:
        `${nodeLabel(graph, to)} の ${input} は ${inputDef.type} を受け取る入力です。` +
        `${nodeLabel(graph, from)} の出力 ${output.name} は ${output.type} なので、つなげません。` +
        typeHint(output.type, inputDef.type),
    };
  }
  if (from === to) {
    return { ok: false, reason: '自分自身の出力を自分の入力にはつなげません（輪になります）。' };
  }
  if (reaches(graph, to, from)) {
    return {
      ok: false,
      reason: `${nodeLabel(graph, to)} の先をたどると ${nodeLabel(graph, from)} に戻ってくるため、この線を引くと輪になります。輪のあるグラフは実行順が決められません。`,
    };
  }
  const replaced = graph.links.find((link) => link.to === to && link.input === input) ?? null;
  return { ok: true, replaced };
}

/** よくある取り違えに、次の一手を添える */
function typeHint(have: string, want: string): string {
  if (have === 'LATENT' && want === 'IMAGE') return '潜在画像を画像にするには、間に VAE Decode を挟みます。';
  if (have === 'IMAGE' && want === 'LATENT') return '画像を潜在画像にするには、間に VAE Encode を挟みます。';
  if (have === 'CLIP' && want === 'CONDITIONING') return 'CLIP から CONDITIONING を作るのは CLIP Text Encode です。';
  if (have === 'MODEL' && want === 'CLIP') return 'CLIP は Load Checkpoint の 2 番目の出力です。';
  return '';
}

export function connect(graph: Graph, from: string, slot: number, to: string, input: string): Graph {
  const result = canConnect(graph, from, slot, to, input);
  if (!result.ok) return graph;
  return {
    ...graph,
    links: [
      ...graph.links.filter((link) => !(link.to === to && link.input === input)),
      { from, slot, to, input },
    ],
  };
}

export function disconnect(graph: Graph, to: string, input: string): Graph {
  return { ...graph, links: graph.links.filter((link) => !(link.to === to && link.input === input)) };
}

export function linkInto(graph: Graph, to: string, input: string): GraphLink | undefined {
  return graph.links.find((link) => link.to === to && link.input === input);
}

// ---------------------------------------------------------------------------
// 実行（Queue）
// ---------------------------------------------------------------------------

export type QueueIssue = { nodeId: string | null; message: string };

export type QueueResult = {
  ok: boolean;
  issues: QueueIssue[];
  /** 実行される順（ノード ID） */
  order: string[];
  /** 置いてあるが、どの出力ノードにもつながっていないので実行されないノード */
  skipped: string[];
};

/**
 * 出力ノードから入力側へ深さ優先でたどり、帰りがけ順に並べる。
 * 依存するノードは必ず先に来る（トポロジカル順）。
 */
export function queue(graph: Graph): QueueResult {
  const outputs = graph.nodes
    .filter((node) => getNodeDef(node.classType).isOutput)
    .sort((a, b) => Number(a.id) - Number(b.id));

  if (outputs.length === 0) {
    return {
      ok: false,
      issues: [
        {
          nodeId: null,
          message:
            '出力ノード（Save Image か Preview Image）がありません。ComfyUI は出力ノードから逆にたどって実行するノードを決めるので、実行するものがありません（本体では「Prompt has no outputs」というエラーになります）。',
        },
      ],
      order: [],
      skipped: graph.nodes.map((node) => node.id),
    };
  }

  const order: string[] = [];
  const visited = new Set<string>();
  const issues: QueueIssue[] = [];

  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    const node = findNode(graph, id)!;
    const def = getNodeDef(node.classType);
    for (const input of def.inputs) {
      const link = linkInto(graph, id, input.name);
      if (link) {
        visit(link.from);
      } else if (!input.optional) {
        issues.push({
          nodeId: id,
          message: `${nodeLabel(graph, id)} の入力 ${input.name}（${input.type}）がつながっていません。`,
        });
      }
    }
    order.push(id);
  };

  for (const output of outputs) visit(output.id);

  const skipped = graph.nodes.map((node) => node.id).filter((id) => !visited.has(id));
  return { ok: issues.length === 0, issues, order, skipped };
}

// ---------------------------------------------------------------------------
// API 形式
// ---------------------------------------------------------------------------

export type ApiPrompt = Record<
  string,
  { class_type: string; inputs: Record<string, string | number | [string, number]> }
>;

/** 画面から書き出す API 形式と同じく、置いてあるノードをすべて含める（つながっていない入力は省く） */
export function toApiJson(graph: Graph): ApiPrompt {
  const prompt: ApiPrompt = {};
  const sorted = [...graph.nodes].sort((a, b) => Number(a.id) - Number(b.id));
  for (const node of sorted) {
    const def = getNodeDef(node.classType);
    const inputs: ApiPrompt[string]['inputs'] = {};
    for (const input of def.inputs) {
      const link = linkInto(graph, node.id, input.name);
      if (link) inputs[input.name] = [link.from, link.slot];
    }
    for (const widget of def.widgets) inputs[widget.name] = node.widgets[widget.name] ?? widget.default;
    prompt[node.id] = { class_type: node.classType, inputs };
  }
  return prompt;
}

// ---------------------------------------------------------------------------
// ひな形と課題
// ---------------------------------------------------------------------------

/** 既定のワークフロー。ノード ID は記事の API 形式の例とそろえている */
export function buildTxt2img(): Graph {
  let graph: Graph = EMPTY_GRAPH;
  graph = addNode(graph, 'KSampler', '3');
  graph = addNode(graph, 'CheckpointLoaderSimple', '4');
  graph = addNode(graph, 'EmptyLatentImage', '5');
  graph = addNode(graph, 'CLIPTextEncode', '6');
  graph = addNode(graph, 'CLIPTextEncode', '7');
  graph = addNode(graph, 'VAEDecode', '8');
  graph = addNode(graph, 'SaveImage', '9');
  graph = setWidget(graph, '6', 'text', EXAMPLE.positive);
  graph = setWidget(graph, '7', 'text', EXAMPLE.negative);
  graph = connect(graph, '4', 0, '3', 'model');
  graph = connect(graph, '4', 1, '6', 'clip');
  graph = connect(graph, '4', 1, '7', 'clip');
  graph = connect(graph, '6', 0, '3', 'positive');
  graph = connect(graph, '7', 0, '3', 'negative');
  graph = connect(graph, '5', 0, '3', 'latent_image');
  graph = connect(graph, '3', 0, '8', 'samples');
  graph = connect(graph, '4', 2, '8', 'vae');
  graph = connect(graph, '8', 0, '9', 'images');
  return graph;
}

export type TaskCheck = { label: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  goal: string;
  /** 課題を始めるときのグラフ */
  start: () => Graph;
  /** 関係する記事 */
  slug: string;
  checks: (graph: Graph) => TaskCheck[];
};

function nodesOf(graph: Graph, classType: string): GraphNode[] {
  return graph.nodes.filter((node) => node.classType === classType);
}

/** to の input に、classType のノードが直接つながっているか（slot も指定できる） */
function fedBy(graph: Graph, to: string, input: string, classType: string, slot?: number): GraphNode | undefined {
  const link = linkInto(graph, to, input);
  if (!link || (slot !== undefined && link.slot !== slot)) return undefined;
  const node = findNode(graph, link.from);
  return node?.classType === classType ? node : undefined;
}

function hasImageOutput(graph: Graph, decode: GraphNode): boolean {
  return graph.links.some(
    (link) =>
      link.from === decode.id &&
      ['SaveImage', 'PreviewImage'].includes(findNode(graph, link.to)?.classType ?? ''),
  );
}

function queueOk(graph: Graph): TaskCheck {
  return { label: '「実行」を押してもエラーが出ない', done: queue(graph).ok };
}

function denoiseOf(node: GraphNode): number {
  return Number(node.widgets.denoise);
}

export const TASKS: Task[] = [
  {
    id: 'txt2img',
    title: '1. txt2img を組む',
    goal: '何もない所から、既定のワークフロー（7 ノード・9 本の線）を組み立てます。',
    start: () => EMPTY_GRAPH,
    slug: 'ksampler',
    checks: (graph) => {
      const samplers = nodesOf(graph, 'KSampler');
      const ok = (fn: (k: GraphNode) => boolean) => samplers.some(fn);
      return [
        { label: 'KSampler の model に Load Checkpoint の MODEL がつながっている', done: ok((k) => !!fedBy(graph, k.id, 'model', 'CheckpointLoaderSimple', 0)) },
        {
          label: 'KSampler の positive と negative に、別々の CLIP Text Encode がつながっている',
          done: ok((k) => {
            const p = fedBy(graph, k.id, 'positive', 'CLIPTextEncode');
            const n = fedBy(graph, k.id, 'negative', 'CLIPTextEncode');
            return !!p && !!n && p.id !== n.id;
          }),
        },
        { label: 'KSampler の latent_image に Empty Latent Image がつながっている', done: ok((k) => !!fedBy(graph, k.id, 'latent_image', 'EmptyLatentImage')) },
        {
          label: 'VAE Decode が KSampler の結果を画像にして、Save Image か Preview Image に渡している',
          done: nodesOf(graph, 'VAEDecode').some((d) => !!fedBy(graph, d.id, 'samples', 'KSampler') && hasImageOutput(graph, d)),
        },
        queueOk(graph),
      ];
    },
  },
  {
    id: 'img2img',
    title: '2. img2img に変える',
    goal: '白紙（Empty Latent Image）の代わりに、手持ちの画像から描き始めるように変えます。',
    start: buildTxt2img,
    slug: 'img2img',
    checks: (graph) => {
      const encoders = nodesOf(graph, 'VAEEncode');
      const samplers = nodesOf(graph, 'KSampler');
      return [
        { label: 'VAE Encode の pixels に Load Image の IMAGE がつながっている', done: encoders.some((e) => !!fedBy(graph, e.id, 'pixels', 'LoadImage', 0)) },
        { label: 'VAE Encode の vae に VAE がつながっている', done: encoders.some((e) => !!linkInto(graph, e.id, 'vae')) },
        { label: 'KSampler の latent_image に VAE Encode がつながっている', done: samplers.some((k) => !!fedBy(graph, k.id, 'latent_image', 'VAEEncode')) },
        {
          label: 'その KSampler の denoise を 1 より小さくしている（元の画像を残す）',
          done: samplers.some((k) => !!fedBy(graph, k.id, 'latent_image', 'VAEEncode') && denoiseOf(k) < 1 && denoiseOf(k) > 0),
        },
        queueOk(graph),
      ];
    },
  },
  {
    id: 'lora',
    title: '3. LoRA を挟む',
    goal: 'Load Checkpoint の MODEL と CLIP を、Load LoRA (Model and CLIP) を通してから使うように変えます。',
    start: buildTxt2img,
    slug: 'lora',
    checks: (graph) => {
      const loras = nodesOf(graph, 'LoraLoader');
      const encoders = nodesOf(graph, 'CLIPTextEncode');
      const samplers = nodesOf(graph, 'KSampler');
      return [
        {
          label: 'Load LoRA (Model and CLIP) の model と clip に、Load Checkpoint の MODEL と CLIP がつながっている',
          done: loras.some(
            (l) => !!fedBy(graph, l.id, 'model', 'CheckpointLoaderSimple', 0) && !!fedBy(graph, l.id, 'clip', 'CheckpointLoaderSimple', 1),
          ),
        },
        { label: 'KSampler の model が Load LoRA (Model and CLIP) から来ている', done: samplers.some((k) => !!fedBy(graph, k.id, 'model', 'LoraLoader', 0)) },
        {
          label: 'CLIP Text Encode（2 つとも）の clip が Load LoRA (Model and CLIP) から来ている',
          done: encoders.length >= 2 && encoders.every((e) => !!fedBy(graph, e.id, 'clip', 'LoraLoader', 1)),
        },
        queueOk(graph),
      ];
    },
  },
  {
    id: 'hires-fix',
    title: '4. Hires fix を足す',
    goal: '1 回目の結果を潜在画像のまま拡大し、2 つ目の KSampler で描き直してから画像にします。',
    start: buildTxt2img,
    slug: 'hires-fix',
    checks: (graph) => {
      const upscalers = nodesOf(graph, 'LatentUpscaleBy');
      const samplers = nodesOf(graph, 'KSampler');
      const second = samplers.filter((k) => !!fedBy(graph, k.id, 'latent_image', 'LatentUpscaleBy'));
      return [
        { label: 'KSampler が 2 つある', done: samplers.length >= 2 },
        { label: 'Upscale Latent By の samples に、1 つ目の KSampler がつながっている', done: upscalers.some((u) => !!fedBy(graph, u.id, 'samples', 'KSampler')) },
        { label: '2 つ目の KSampler の latent_image に Upscale Latent By がつながっている', done: second.length > 0 },
        { label: '2 つ目の KSampler の denoise を 1 より小さくしている', done: second.some((k) => denoiseOf(k) < 1 && denoiseOf(k) > 0) },
        {
          label: 'VAE Decode が 2 つ目の KSampler の結果を画像にしている',
          done: nodesOf(graph, 'VAEDecode').some((d) => {
            const k = fedBy(graph, d.id, 'samples', 'KSampler');
            return !!k && second.some((s) => s.id === k.id) && hasImageOutput(graph, d);
          }),
        },
        queueOk(graph),
      ];
    },
  },
];

export function getTask(id: string): Task | undefined {
  return TASKS.find((task) => task.id === id);
}

/** 型名から、その型の出力を持つノードの一覧（ヒント表示用） */
export function producersOf(type: string, defs: NodeDef[]): NodeDef[] {
  return defs.filter((def) => def.outputs.some((output) => output.type === type));
}
