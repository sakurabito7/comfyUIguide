import { describe, expect, it } from 'vitest';

import { NODE_DEFS, NODE_DEF_MAP } from '@/data/nodes';
import { getSocketType, parseSocket } from '@/data/socket-types';
import { getAllTopics, getTopic } from '@/lib/content';
import {
  EMPTY_GRAPH,
  TASKS,
  addNode,
  buildTxt2img,
  canConnect,
  connect,
  queue,
  removeNode,
  setWidget,
  toApiJson,
  type Graph,
} from '@/lib/practice';

describe('ノード定義（data/nodes.ts）と記事の一致', () => {
  it('定義に使っている型はすべて data/socket-types.ts にある', () => {
    for (const def of NODE_DEFS) {
      for (const socket of [...def.inputs, ...def.outputs]) {
        expect(getSocketType(socket.type), `${def.classType}.${socket.name}`).toBeDefined();
      }
    }
  });

  it('定義の slug は公開済みの記事である', () => {
    for (const def of NODE_DEFS) {
      if (!def.slug) continue;
      expect(getTopic(def.slug)?.status, `${def.classType} → ${def.slug}`).toBe('published');
    }
  });

  it('ノード記事の入力（名前と型）と出力の型が、練習の定義と同じである', () => {
    let compared = 0;
    for (const topic of getAllTopics()) {
      if (topic.kind !== 'node' || !topic.nodeClass) continue;
      const def = NODE_DEF_MAP.get(topic.nodeClass);
      if (!def) continue;
      compared += 1;
      const articleInputs = topic.inputs.map((s) => `${parseSocket(s).name}: ${parseSocket(s).type}`);
      const defInputs = def.inputs.map((i) => `${i.name}: ${i.type}`);
      expect(defInputs, `${topic.slug} の inputs`).toEqual(articleInputs);
      expect(
        def.outputs.map((o) => o.type),
        `${topic.slug} の outputs`,
      ).toEqual(topic.outputs.map((s) => parseSocket(s).type));
    }
    // 基本ワークフローのノード記事は必ず照合されている
    expect(compared).toBeGreaterThanOrEqual(8);
  });
});

describe('線を引く', () => {
  const base = (): Graph => {
    let g = addNode(EMPTY_GRAPH, 'KSampler', '1');
    g = addNode(g, 'VAEDecode', '2');
    g = addNode(g, 'EmptyLatentImage', '3');
    return g;
  };

  it('同じ型ならつなげる', () => {
    expect(canConnect(base(), '3', 0, '1', 'latent_image').ok).toBe(true);
  });

  it('型が違えば理由と次の一手を返す', () => {
    let g = addNode(base(), 'SaveImage', '4');
    const result = canConnect(g, '1', 0, '4', 'images');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('IMAGE');
      expect(result.reason).toContain('LATENT');
      expect(result.reason).toContain('VAE Decode');
    }
    g = connect(g, '1', 0, '4', 'images');
    expect(g.links).toHaveLength(0);
  });

  it('入力にはすでにある線と入れ替わる', () => {
    let g = addNode(base(), 'EmptyLatentImage', '5');
    g = connect(g, '3', 0, '1', 'latent_image');
    const result = canConnect(g, '5', 0, '1', 'latent_image');
    expect(result.ok && result.replaced?.from).toBe('3');
    g = connect(g, '5', 0, '1', 'latent_image');
    expect(g.links).toEqual([{ from: '5', slot: 0, to: '1', input: 'latent_image' }]);
  });

  it('輪になる線は引けない', () => {
    let g = addNode(EMPTY_GRAPH, 'KSampler', '1');
    g = addNode(g, 'KSampler', '2');
    g = connect(g, '1', 0, '2', 'latent_image');
    expect(canConnect(g, '2', 0, '1', 'latent_image').ok).toBe(false);
    expect(canConnect(g, '1', 0, '1', 'latent_image').ok).toBe(false);
  });

  it('ノードを消すと、その線も消える', () => {
    const g = removeNode(buildTxt2img(), '4');
    expect(g.links.some((l) => l.from === '4' || l.to === '4')).toBe(false);
  });
});

describe('実行（Queue）', () => {
  it('既定のワークフローは、依存するノードが先に来る順で実行される', () => {
    const result = queue(buildTxt2img());
    expect(result.ok).toBe(true);
    expect(result.order).toEqual(['4', '6', '7', '5', '3', '8', '9']);
    expect(result.skipped).toEqual([]);
  });

  it('出力ノードがなければ実行できない', () => {
    const result = queue(removeNode(buildTxt2img(), '9'));
    expect(result.ok).toBe(false);
    expect(result.issues[0].message).toContain('出力ノード');
  });

  it('必須の入力がつながっていなければ指摘する', () => {
    const g = removeNode(buildTxt2img(), '5');
    const result = queue(g);
    expect(result.ok).toBe(false);
    expect(result.issues.map((i) => i.message).join()).toContain('latent_image');
  });

  it('どの出力ノードにもつながっていないノードは実行されない', () => {
    const g = addNode(buildTxt2img(), 'EmptyLatentImage', '10');
    expect(queue(g).skipped).toEqual(['10']);
  });

  it('省略できる入力は、つながっていなくてもよい', () => {
    let g = buildTxt2img();
    g = addNode(g, 'ControlNetLoader', '10');
    g = addNode(g, 'LoadImage', '11');
    g = addNode(g, 'ControlNetApplyAdvanced', '12');
    g = connect(g, '6', 0, '12', 'positive');
    g = connect(g, '7', 0, '12', 'negative');
    g = connect(g, '10', 0, '12', 'control_net');
    g = connect(g, '11', 0, '12', 'image');
    g = connect(g, '12', 0, '3', 'positive');
    g = connect(g, '12', 1, '3', 'negative');
    expect(queue(g).ok).toBe(true);
  });
});

describe('API 形式', () => {
  it('既定のワークフローの KSampler は、記事の例と同じ形になる', () => {
    const json = toApiJson(buildTxt2img());
    expect(json['3']).toEqual({
      class_type: 'KSampler',
      inputs: {
        model: ['4', 0],
        positive: ['6', 0],
        negative: ['7', 0],
        latent_image: ['5', 0],
        seed: 42,
        steps: 25,
        cfg: 7.0,
        sampler_name: 'euler',
        scheduler: 'normal',
        denoise: 1.0,
      },
    });
    expect(json['8'].inputs).toEqual({ samples: ['3', 0], vae: ['4', 2] });
    expect(Object.keys(json)).toEqual(['3', '4', '5', '6', '7', '8', '9']);
  });
});

describe('課題', () => {
  const done = (taskId: string, g: Graph) =>
    TASKS.find((t) => t.id === taskId)!.checks(g).every((c) => c.done);

  it('課題は始めた時点では達成になっていない', () => {
    for (const task of TASKS) expect(done(task.id, task.start()), task.id).toBe(false);
  });

  it('txt2img: 既定のワークフローで達成になる', () => {
    expect(done('txt2img', buildTxt2img())).toBe(true);
  });

  it('img2img: Load Image → VAE Encode → KSampler、denoise < 1 で達成になる', () => {
    let g = buildTxt2img();
    g = addNode(g, 'LoadImage', '10');
    g = addNode(g, 'VAEEncode', '11');
    g = connect(g, '10', 0, '11', 'pixels');
    g = connect(g, '4', 2, '11', 'vae');
    g = connect(g, '11', 0, '3', 'latent_image');
    expect(done('img2img', g)).toBe(false);
    g = setWidget(g, '3', 'denoise', 0.6);
    expect(done('img2img', g)).toBe(true);
    // 外れた Empty Latent Image は実行されないだけで、エラーにはならない
    expect(queue(g).skipped).toEqual(['5']);
  });

  it('LoRA: MODEL と CLIP の両方を通すと達成になる', () => {
    let g = buildTxt2img();
    g = addNode(g, 'LoraLoader', '10');
    g = connect(g, '4', 0, '10', 'model');
    g = connect(g, '4', 1, '10', 'clip');
    g = connect(g, '10', 0, '3', 'model');
    g = connect(g, '10', 1, '6', 'clip');
    expect(done('lora', g)).toBe(false);
    g = connect(g, '10', 1, '7', 'clip');
    expect(done('lora', g)).toBe(true);
  });

  it('Hires fix: 2 つ目の KSampler で描き直すと達成になる', () => {
    let g = buildTxt2img();
    g = addNode(g, 'LatentUpscaleBy', '10');
    g = addNode(g, 'KSampler', '11');
    g = connect(g, '3', 0, '10', 'samples');
    g = connect(g, '4', 0, '11', 'model');
    g = connect(g, '6', 0, '11', 'positive');
    g = connect(g, '7', 0, '11', 'negative');
    g = connect(g, '10', 0, '11', 'latent_image');
    g = setWidget(g, '11', 'denoise', 0.5);
    g = connect(g, '11', 0, '8', 'samples');
    expect(done('hires-fix', g)).toBe(true);
    expect(queue(g).order).toEqual(['4', '6', '7', '5', '3', '10', '11', '8', '9']);
  });
});
