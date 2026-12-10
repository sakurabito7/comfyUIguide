/**
 * 系統別ワークフロー（/families）のデータ。
 *
 * 1 系統 = 1 ページ（/families/{slug}）= 1 枚の図（public/assets/family-{slug}-flow-ja.svg）。
 * 図の登録（data/diagrams.ts）はこの一覧から自動で作る。
 * ファイル名・推奨値は ComfyUI の公式テンプレートと各モデルの配布ページに合わせ、
 * 確かめた時期を FAMILY_CHECKED に書く。
 */

export const FAMILY_CHECKED = "2026 年 12 月";

export type FamilyKind = "image" | "video";

export const FAMILY_KINDS: { id: FamilyKind; title: string; lead: string }[] = [
  {
    id: "image",
    title: "画像生成",
    lead: "1 枚の画像を作る系統です。字下げしたものは、親の系統を追加学習した派生モデルで、ワークフローの形は親と同じです。",
  },
  {
    id: "video",
    title: "動画生成",
    lead: "潜在画像に「時間（コマ数）」の次元が増えた系統です。最後に VAE Decode でコマの並びにし、動画として保存します。",
  },
];

export type ModelFamily = {
  slug: string;
  name: string;
  kind: FamilyKind;
  /** 派生モデルのとき、親の系統の slug */
  parent?: string;
  /** 一覧の木で、リンクではない見出しの下にまとめるとき（例: Wan の T2V と I2V） */
  group?: string;
  /** public/assets/{diagramId}-flow-ja.svg */
  diagramId: string;
  /** 一覧に出す一言 */
  summary: string;
  /** ページ冒頭の説明 */
  intro: string;
  /** 図の見出しと説明（data/diagrams.ts に渡す） */
  diagramTitle: string;
  diagramDescription: string;
  facts: { label: string; value: string }[];
  /** 基本ワークフロー（SDXL の txt2img）から変えるところ */
  points: string[];
  files: { file: string; folder: string; node: string }[];
  settings: { name: string; value: string; note?: string }[];
  tips: string[];
  /** 関係する解説記事の slug */
  topics: string[];
  sources: { label: string; url: string }[];
  /** 一覧の見比べ表 */
  compare: { loader: string; text: string; latent: string; sampler: string };
};

export const MODEL_FAMILIES: ModelFamily[] = [
  // ------------------------------------------------------------------ 画像
  {
    slug: "sd15",
    name: "Stable Diffusion 1.5",
    kind: "image",
    diagramId: "family-sd15",
    summary:
      "軽くて対応する追加モデルが最も多い、古くからの定番。512 × 512 で描く。",
    intro:
      "Stable Diffusion 1.5（SD1.5）は 2022 年に公開された系統で、今でも LoRA や ControlNet などの追加モデルが最も多くそろっています。必要なメモリが少なく、古い GPU でも動きます。ワークフローは基本ワークフローと同じ 7 ノードで、違うのは画像の大きさ（512 × 512）とチェックポイントです。",
    diagramTitle: "Stable Diffusion 1.5 のワークフロー",
    diagramDescription:
      "基本ワークフローと同じ 7 ノード。チェックポイントを SD1.5 にし、Empty Latent Image を 512 × 512 にする。値は ComfyUI に組み込みの既定のグラフに合わせている。",
    facts: [
      { label: "開発元", value: "Runway・Stability AI" },
      { label: "公開", value: "2022 年 10 月" },
      { label: "標準の大きさ", value: "512 × 512" },
      {
        label: "読み方",
        value: "Load Checkpoint 1 つ（MODEL・CLIP・VAE 入り）",
      },
    ],
    points: [
      "Load Checkpoint で SD1.5 のチェックポイント（v1-5-pruned-emaonly-fp16 など）を選びます。",
      "Empty Latent Image を 512 × 512 にします。1024 × 1024 で描くと、同じものが何度も繰り返された絵になりやすくなります。",
      "既定のグラフの KSampler は steps 20・cfg 8.0・euler・normal です。",
    ],
    files: [
      {
        file: "v1-5-pruned-emaonly-fp16.safetensors",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
    ],
    settings: [
      {
        name: "大きさ",
        value: "512 × 512",
        note: "横長なら 768 × 512 など。辺は 8 の倍数",
      },
      { name: "steps", value: "20〜30" },
      { name: "cfg", value: "7〜8" },
      {
        name: "sampler / scheduler",
        value: "euler・normal、dpmpp_2m・karras など",
      },
    ],
    tips: [
      "LoRA・ControlNet・VAE などの追加モデルも SD1.5 用を選びます。SDXL 用とは混ぜられません。",
      "大きな画像が欲しいときは、512 前後で描いてから Hires fix や拡大モデルで大きくします。",
    ],
    topics: ["load-checkpoint", "empty-latent-image", "ksampler", "hires-fix"],
    sources: [
      {
        label: "Comfy-Org/stable-diffusion-v1-5-archive（Hugging Face）",
        url: "https://huggingface.co/Comfy-Org/stable-diffusion-v1-5-archive",
      },
      {
        label: "ComfyUI 公式ドキュメント：Text to Image",
        url: "https://docs.comfy.org/tutorials/basic/text-to-image",
      },
    ],
    compare: {
      loader: "Load Checkpoint",
      text: "CLIP Text Encode × 2",
      latent: "Empty Latent Image（512）",
      sampler: "KSampler・cfg 7〜8",
    },
  },
  {
    slug: "sdxl",
    name: "SDXL",
    kind: "image",
    diagramId: "family-sdxl",
    summary:
      "このサイトの基本ワークフローの系統。1024 × 1024 で描き、派生モデルが多い。",
    intro:
      "SDXL は SD1.5 の次の世代で、1024 × 1024 で描くように学習されています。このサイトの基本ワークフローは SDXL で組んでいるので、図は基本ワークフローそのものです。Pony・Illustrious・Juggernaut のように、SDXL を追加学習した派生モデルがたくさんあり、どれも同じワークフローで動きます。",
    diagramTitle: "SDXL のワークフロー",
    diagramDescription:
      "基本ワークフローと同じ 7 ノード。公式テンプレート（SDXL1.0: Text to Image）では KSampler を dpmpp_2m・karras にしている。",
    facts: [
      { label: "開発元", value: "Stability AI" },
      { label: "公開", value: "2023 年 7 月" },
      {
        label: "標準の大きさ",
        value: "1024 × 1024（画素数が同じくらいの縦長・横長も可）",
      },
      {
        label: "読み方",
        value: "Load Checkpoint 1 つ（MODEL・CLIP・VAE 入り）",
      },
    ],
    points: [
      "ノードと線は基本ワークフローと同じです。Load Checkpoint で sd_xl_base_1.0 を選びます。",
      "公式テンプレートでは KSampler を steps 25・cfg 7・dpmpp_2m・karras にしています。",
      "昔の作例にある「リファイナー」（仕上げ用の 2 つ目のチェックポイント）は、今の公式テンプレートの基本形には入っていません。",
    ],
    files: [
      {
        file: "sd_xl_base_1.0.safetensors",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
    ],
    settings: [
      {
        name: "大きさ",
        value: "1024 × 1024",
        note: "832 × 1216、1216 × 832 なども画素数がほぼ同じ",
      },
      { name: "steps", value: "25〜30" },
      { name: "cfg", value: "5〜7" },
      {
        name: "sampler / scheduler",
        value: "dpmpp_2m・karras、euler・normal など",
      },
    ],
    tips: [
      "512 × 512 で描くと崩れやすくなります。SDXL は 1024 前後で描きます。",
      "LoRA・ControlNet も SDXL 用を選びます。派生モデル（Pony・Illustrious など）用の LoRA は、その派生モデルで使うのが確実です。",
    ],
    topics: [
      "load-checkpoint",
      "ksampler",
      "samplers-and-schedulers",
      "model-families",
    ],
    sources: [
      {
        label: "stabilityai/stable-diffusion-xl-base-1.0（Hugging Face）",
        url: "https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0",
      },
      {
        label: "ComfyUI の作例：SDXL",
        url: "https://comfyanonymous.github.io/ComfyUI_examples/sdxl/",
      },
    ],
    compare: {
      loader: "Load Checkpoint",
      text: "CLIP Text Encode × 2",
      latent: "Empty Latent Image（1024）",
      sampler: "KSampler・cfg 5〜7",
    },
  },
  {
    slug: "pony",
    name: "Pony Diffusion V6 XL",
    kind: "image",
    parent: "sdxl",
    diagramId: "family-pony",
    summary:
      "SDXL の派生。プロンプトの先頭に score_9 などの決まった語を付ける。",
    intro:
      "Pony Diffusion V6 XL は、SDXL をイラスト・アニメ調の画像で大きく追加学習したモデルです。ワークフローは SDXL と同じですが、プロンプトの書き方に決まりがあり、先頭に score_9, score_8_up … という「品質の語」を付けます。Pony を土台にした派生モデルや LoRA もたくさんあります。",
    diagramTitle: "Pony Diffusion V6 XL のワークフロー",
    diagramDescription:
      "SDXL と同じ 7 ノード。ポジティブの先頭に score_9, score_8_up などを付け、ネガティブは空でよい。KSampler は euler_ancestral・25 ステップ。",
    facts: [
      { label: "開発元", value: "PurpleSmartAI（AstraliteHeart）" },
      { label: "公開", value: "2024 年 1 月" },
      { label: "土台", value: "SDXL" },
      { label: "標準の大きさ", value: "1024 × 1024" },
    ],
    points: [
      "ノードと線は SDXL と同じです。Load Checkpoint で Pony のチェックポイントを選びます。",
      "ポジティブの先頭に「score_9, score_8_up, score_7_up, score_6_up, score_5_up, score_4_up」を付けてから、描きたいものを書きます。score_9 だけでは効きが弱くなります。",
      "作者の推奨は Euler a（ComfyUI では euler_ancestral）・25 ステップ・1024 です。ネガティブは基本的に要りません。",
    ],
    files: [
      {
        file: "ponyDiffusionV6XL_v6.safetensors（配布名は v6.safetensors）",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
      {
        file: "sdxl_vae.safetensors（任意）",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      { name: "大きさ", value: "1024 × 1024 前後" },
      { name: "steps", value: "25" },
      {
        name: "cfg",
        value: "7 前後",
        note: "作者は明記していない。よく使われる値",
      },
      { name: "sampler / scheduler", value: "euler_ancestral・normal" },
      {
        name: "プロンプトの追加の語",
        value: "source_anime、rating_safe など",
        note: "絵柄・年齢制限の向きを指定する",
      },
    ],
    tips: [
      "配布ページには「クリップスキップ 2 で使う」とあります。ComfyUI の SDXL 用テキストエンコーダーは最初から最後から 2 番目の層を使うため、CLIP Set Last Layer を足さなくても同じになります。",
      "Pony 用の LoRA は、普通の SDXL では効き方が変わることがあります。",
    ],
    topics: [
      "clip-text-encode",
      "positive-negative",
      "samplers-and-schedulers",
      "lora",
    ],
    sources: [
      {
        label: "Pony Diffusion V6 XL（Civitai）",
        url: "https://civitai.com/models/257749/pony-diffusion-v6-xl",
      },
    ],
    compare: {
      loader: "Load Checkpoint",
      text: "score_9… を先頭に付ける",
      latent: "Empty Latent Image（1024）",
      sampler: "euler_ancestral・25 歩",
    },
  },
  {
    slug: "illustrious",
    name: "Illustrious XL",
    kind: "image",
    parent: "sdxl",
    diagramId: "family-illustrious",
    summary:
      "SDXL の派生。アニメ調が得意で、Danbooru のタグでプロンプトを書く。",
    intro:
      "Illustrious XL は、SDXL をアニメ・イラストの画像で追加学習したモデルです。キャラクターや構図をタグ（Danbooru 形式）で細かく指定できるのが特長で、NoobAI など Illustrious を土台にした派生モデルも広く使われています。ワークフローは SDXL と同じです。",
    diagramTitle: "Illustrious XL のワークフロー",
    diagramDescription:
      "SDXL と同じ 7 ノード。品質タグと Danbooru のタグでプロンプトを書き、KSampler は euler_ancestral・cfg 6 前後。",
    facts: [
      { label: "開発元", value: "OnomaAI Research" },
      { label: "公開", value: "2024 年 9 月（v0.1）" },
      { label: "土台", value: "SDXL" },
      {
        label: "標準の大きさ",
        value: "1024 × 1024（v1.0 以降はより大きくも描ける）",
      },
    ],
    points: [
      "ノードと線は SDXL と同じです。Load Checkpoint で Illustrious のチェックポイントを選びます。",
      "ポジティブは「masterpiece, best quality」などの品質タグのあとに、1girl, solo, … のようなタグを並べます。ネガティブに「worst quality, low quality, lowres」などを入れます。",
      "配布元の推奨は Euler a（euler_ancestral）・20〜28 ステップ・cfg 5〜7.5 です。",
    ],
    files: [
      {
        file: "Illustrious-XL-v0.1.safetensors（v1.0・v2.0 などもある）",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
    ],
    settings: [
      {
        name: "大きさ",
        value: "1024 × 1024 前後",
        note: "v1.0 以降は 1536 前後も案内されている",
      },
      { name: "steps", value: "20〜28" },
      { name: "cfg", value: "5〜7.5" },
      { name: "sampler / scheduler", value: "euler_ancestral・normal" },
    ],
    tips: [
      "クリップスキップ 2 を勧める解説もありますが、ComfyUI の SDXL 用テキストエンコーダーは最初からその状態です。",
      "派生モデル（NoobAI など）は推奨の値が少しずつ違います。使うモデルの配布ページも確かめてください。",
    ],
    topics: [
      "clip-text-encode",
      "positive-negative",
      "cfg",
      "samplers-and-schedulers",
    ],
    sources: [
      {
        label:
          "OnomaAIResearch/Illustrious-xl-early-release-v0（Hugging Face）",
        url: "https://huggingface.co/OnomaAIResearch/Illustrious-xl-early-release-v0",
      },
      {
        label: "Illustrious XL（Civitai）",
        url: "https://civitai.com/models/795765/illustrious-xl",
      },
    ],
    compare: {
      loader: "Load Checkpoint",
      text: "品質タグ＋Danbooru タグ",
      latent: "Empty Latent Image（1024）",
      sampler: "euler_ancestral・cfg 5〜7.5",
    },
  },
  {
    slug: "juggernaut",
    name: "Juggernaut XL",
    kind: "image",
    parent: "sdxl",
    diagramId: "family-juggernaut",
    summary: "SDXL の派生。写真のような絵が得意で、cfg を低めにする。",
    intro:
      "Juggernaut XL は、SDXL を写真・写実的な画像で追加学習したモデルです。人物や風景を写真のように描くのが得意で、文章で書いたプロンプトもよく理解します。ワークフローは SDXL と同じで、配布ページの推奨に合わせてサンプラーと cfg を変えます。",
    diagramTitle: "Juggernaut XL のワークフロー",
    diagramDescription:
      "SDXL と同じ 7 ノード。832 × 1216 の縦長で、KSampler を dpmpp_2m_sde・karras・35 ステップ・cfg 4.5 にし、ネガティブは空から始める。",
    facts: [
      { label: "開発元", value: "RunDiffusion（KandooAI）" },
      { label: "最新版", value: "Ragnarok（以前は XI・X・v9）" },
      { label: "土台", value: "SDXL" },
      {
        label: "標準の大きさ",
        value: "832 × 1216（SDXL の大きさならどれでも）",
      },
    ],
    points: [
      "ノードと線は SDXL と同じです。Load Checkpoint で Juggernaut のチェックポイントを選びます（VAE は中に入っています）。",
      "推奨は DPM++ 2M SDE（dpmpp_2m_sde・karras）・30〜40 ステップ・cfg 3〜6 です。cfg を上げすぎると、色が濃く硬い絵になります。",
      "ネガティブは空から始め、気になるものが出たときに足します。",
    ],
    files: [
      {
        file: "JuggernautXL_Ragnarok_ByRunDiffusion.safetensors",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
    ],
    settings: [
      { name: "大きさ", value: "832 × 1216", note: "1024 × 1024 なども可" },
      { name: "steps", value: "30〜40" },
      { name: "cfg", value: "3〜6" },
      { name: "sampler / scheduler", value: "dpmpp_2m_sde・karras" },
      {
        name: "軽量版（Lightning）",
        value: "4〜6 ステップ・cfg 1〜2",
        note: "DPM++ SDE。別のファイル",
      },
    ],
    tips: [
      "古い版（v9）の推奨は DPM++ 2M Karras です。使う版の配布ページの値に合わせてください。",
      "仕上げに拡大する場合、配布ページでは拡大モデルで 1.5 倍・denoise 0.3 前後を勧めています。",
    ],
    topics: [
      "cfg",
      "samplers-and-schedulers",
      "upscale-model",
      "download-from-civitai",
    ],
    sources: [
      {
        label: "Juggernaut XL（Civitai）",
        url: "https://civitai.com/models/133005/juggernaut-xl",
      },
      {
        label: "RunDiffusion/Juggernaut-XL-v9（Hugging Face）",
        url: "https://huggingface.co/RunDiffusion/Juggernaut-XL-v9",
      },
    ],
    compare: {
      loader: "Load Checkpoint",
      text: "文章でも書ける。ネガティブは空から",
      latent: "Empty Latent Image（832 × 1216）",
      sampler: "dpmpp_2m_sde・cfg 3〜6",
    },
  },
  {
    slug: "sd35",
    name: "SD3.5",
    kind: "image",
    diagramId: "family-sd35",
    summary:
      "テキストエンコーダーが 3 つ。白紙の潜在画像は EmptySD3LatentImage で作る。",
    intro:
      "Stable Diffusion 3.5（SD3.5）は、SDXL とは仕組みが違う新しい世代のモデルです（MMDiT）。テキストエンコーダーが 3 つ（clip_l・clip_g・t5xxl）になり、文章のプロンプトを理解しやすくなりました。潜在画像は 16 チャンネルなので、白紙は EmptySD3LatentImage で作ります。",
    diagramTitle: "SD3.5 のワークフロー",
    diagramDescription:
      "テキストエンコーダー入りのチェックポイントを Load Checkpoint で読み、EmptySD3LatentImage で白紙を作る。KSampler は steps 20・cfg 4.0・euler・sgm_uniform（公式テンプレート sd3.5_simple_example）。",
    facts: [
      { label: "開発元", value: "Stability AI" },
      { label: "公開", value: "2024 年 10 月（Large・Large Turbo・Medium）" },
      { label: "標準の大きさ", value: "1024 × 1024" },
      {
        label: "読み方",
        value: "Load Checkpoint 1 つ、または TripleCLIPLoader と組み合わせ",
      },
    ],
    points: [
      "テキストエンコーダー入りのチェックポイント（sd3.5_large_fp8_scaled など）なら、Load Checkpoint 1 つで読めます。",
      "Empty Latent Image の代わりに EmptySD3LatentImage を使います（16 チャンネル）。",
      "KSampler は steps 20・cfg 4 前後・euler・sgm_uniform にします。ネガティブは空の文字列で入れます。",
    ],
    files: [
      {
        file: "sd3.5_large_fp8_scaled.safetensors（テキストエンコーダー入り）",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
      {
        file: "sd3.5_large.safetensors（テキストエンコーダー無し版）",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
      {
        file: "clip_l / clip_g / t5xxl_fp16.safetensors（無し版と組み合わせる）",
        folder: "models/text_encoders/",
        node: "TripleCLIPLoader",
      },
    ],
    settings: [
      { name: "大きさ", value: "1024 × 1024" },
      { name: "steps", value: "20〜28" },
      { name: "cfg", value: "4〜5.5" },
      { name: "sampler / scheduler", value: "euler・sgm_uniform" },
      {
        name: "Large Turbo",
        value: "4 ステップ・cfg 1.2 前後",
        note: "別のファイル",
      },
    ],
    tips: [
      "テキストエンコーダー無し版のチェックポイントを使うときは、TripleCLIPLoader で 3 つのテキストエンコーダーを読み、その CLIP を CLIP Text Encode へつなぎます（Load Checkpoint の CLIP は使いません）。",
      "Empty Latent Image（4 チャンネル）のままだと、形の合わない潜在画像になり失敗します。",
    ],
    topics: [
      "load-checkpoint",
      "latent-space",
      "samplers-and-schedulers",
      "model-folders",
    ],
    sources: [
      {
        label: "ComfyUI の作例：SD3 / SD3.5",
        url: "https://comfyanonymous.github.io/ComfyUI_examples/sd3/",
      },
      {
        label: "Comfy-Org/stable-diffusion-3.5-fp8（Hugging Face）",
        url: "https://huggingface.co/Comfy-Org/stable-diffusion-3.5-fp8",
      },
    ],
    compare: {
      loader: "Load Checkpoint（または ＋TripleCLIPLoader）",
      text: "CLIP Text Encode × 2（ネガティブは空）",
      latent: "EmptySD3LatentImage",
      sampler: "euler・sgm_uniform・cfg 4〜5",
    },
  },
  {
    slug: "flux",
    name: "FLUX",
    kind: "image",
    diagramId: "family-flux",
    summary: "部品ごとのローダーで読み、cfg は 1.0。ネガティブは使わない。",
    intro:
      "FLUX は Black Forest Labs のモデルで、文字入りの画像や複雑な指示に強いのが特長です。ここでは広く使われている FLUX.1 dev で図にしました。モデル・テキストエンコーダー・VAE を別々のファイルで配り、蒸留（少ない計算で済むよう学習し直したもの）のため cfg は 1.0 にし、ネガティブは使いません。",
    diagramTitle: "FLUX.1 dev のワークフロー",
    diagramDescription:
      "Load Diffusion Model・DualCLIPLoader・Load VAE の 3 つで読み、ネガティブは ConditioningZeroOut でゼロにする。白紙は EmptySD3LatentImage、KSampler は steps 20・cfg 1.0・euler・simple（公式テンプレート Flux.1 Dev）。",
    facts: [
      { label: "開発元", value: "Black Forest Labs" },
      {
        label: "公開",
        value: "2024 年 8 月（FLUX.1）、2025 年 11 月（FLUX.2）",
      },
      { label: "標準の大きさ", value: "1024 × 1024" },
      {
        label: "読み方",
        value: "Load Diffusion Model・DualCLIPLoader・Load VAE",
      },
    ],
    points: [
      "Load Checkpoint の代わりに、Load Diffusion Model（flux1-dev）・DualCLIPLoader（clip_l と t5xxl、type は flux）・Load VAE（ae）で読みます。",
      "ネガティブは使わないので、ポジティブの条件を ConditioningZeroOut に通して中身をゼロにし、negative へつなぎます。",
      "KSampler は cfg 1.0・euler・simple にします。白紙の潜在画像は EmptySD3LatentImage で作ります。",
    ],
    files: [
      {
        file: "flux1-dev.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model",
      },
      {
        file: "clip_l.safetensors / t5xxl_fp16.safetensors",
        folder: "models/text_encoders/",
        node: "DualCLIPLoader",
      },
      { file: "ae.safetensors", folder: "models/vae/", node: "Load VAE" },
    ],
    settings: [
      { name: "大きさ", value: "1024 × 1024" },
      { name: "steps", value: "20" },
      { name: "cfg", value: "1.0", note: "蒸留モデルなので上げない" },
      {
        name: "guidance",
        value: "3.5",
        note: "FluxGuidance を挟むと変えられる。無いときも 3.5 として動く",
      },
      { name: "sampler / scheduler", value: "euler・simple" },
    ],
    tips: [
      "昔の作例では、ポジティブの後ろに FluxGuidance（3.5）を挟んでいます。プロンプトへの寄せ方を変えたいときに使います。",
      "FLUX.2 には別の公式テンプレートがあります。テキストエンコーダーが Mistral 1 つ（Load CLIP、type は flux2）になり、SamplerCustomAdvanced・Flux2Scheduler・EmptyFlux2LatentImage で組みます。",
      "FLUX.1 schnell は 4 ステップで描く別の版です。dev とはライセンスも違います。",
    ],
    topics: ["model-families", "model-folders", "cfg", "positive-negative"],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：Flux.1 Text to Image",
        url: "https://docs.comfy.org/tutorials/flux/flux-1-text-to-image",
      },
      {
        label: "ComfyUI 公式ドキュメント：Flux.2 Dev",
        url: "https://docs.comfy.org/tutorials/flux/flux-2-dev",
      },
    ],
    compare: {
      loader: "Load Diffusion Model＋DualCLIPLoader＋Load VAE",
      text: "ポジティブのみ（ネガティブは ZeroOut）",
      latent: "EmptySD3LatentImage",
      sampler: "KSampler・cfg 1.0",
    },
  },
  {
    slug: "qwen-image",
    name: "Qwen-Image",
    kind: "image",
    diagramId: "family-qwen-image",
    summary:
      "画像の中の文字（日本語・中国語も）に強い。ModelSamplingAuraFlow を挟む。",
    intro:
      "Qwen-Image は Alibaba の Qwen チームのモデルで、画像の中に文字を正確に描くのが得意です。テキストエンコーダーに Qwen2.5-VL（言語モデル）を使うため、長い文章の指示もよく理解します。ワークフローは FLUX と同じく部品ごとに読み、MODEL の後ろに ModelSamplingAuraFlow を挟みます。",
    diagramTitle: "Qwen-Image のワークフロー",
    diagramDescription:
      "Load Diffusion Model・Load CLIP（type は qwen_image）・Load VAE で読み、MODEL を ModelSamplingAuraFlow（shift 3.1）に通す。1328 × 1328・steps 20・cfg 4.0・euler・simple（公式テンプレート Qwen-Image）。",
    facts: [
      { label: "開発元", value: "Alibaba（Qwen チーム）" },
      { label: "公開", value: "2025 年 8 月" },
      { label: "標準の大きさ", value: "1328 × 1328" },
      { label: "読み方", value: "Load Diffusion Model・Load CLIP・Load VAE" },
    ],
    points: [
      "Load Diffusion Model（qwen_image）・Load CLIP（Qwen2.5-VL、type は qwen_image）・Load VAE（qwen_image_vae）で読みます。",
      "MODEL は ModelSamplingAuraFlow（shift 3.1）を通してから KSampler へつなぎます。",
      "白紙の潜在画像は EmptySD3LatentImage の 1328 × 1328 で作り、KSampler は steps 20・cfg 4 前後・euler・simple にします。",
    ],
    files: [
      {
        file: "qwen_image_fp8_e4m3fn.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model",
      },
      {
        file: "qwen_2.5_vl_7b_fp8_scaled.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
      {
        file: "qwen_image_vae.safetensors",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      {
        name: "大きさ",
        value: "1328 × 1328",
        note: "横長なら 1664 × 928 など",
      },
      { name: "steps", value: "20" },
      { name: "cfg", value: "2.5〜4" },
      { name: "shift", value: "3.1", note: "ModelSamplingAuraFlow" },
      {
        name: "8 ステップ版",
        value: "Lightning LoRA で steps 8・cfg 1.0",
        note: "LoraLoaderModelOnly を MODEL の後ろに挟む",
      },
    ],
    tips: [
      '画像の中の文字は、プロンプトの中で引用符（"…"）で囲むと指定しやすくなります。',
      "画像の一部を描き直す編集用のモデル（Qwen-Image-Edit）は、別のワークフローになります。",
    ],
    topics: [
      "model-families",
      "model-folders",
      "samplers-and-schedulers",
      "lora",
    ],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：Qwen-Image",
        url: "https://docs.comfy.org/tutorials/image/qwen/qwen-image",
      },
    ],
    compare: {
      loader: "Load Diffusion Model＋Load CLIP＋Load VAE",
      text: "CLIP Text Encode × 2（ネガティブは空）",
      latent: "EmptySD3LatentImage（1328）",
      sampler: "ModelSamplingAuraFlow＋KSampler・cfg 2.5〜4",
    },
  },
  {
    slug: "z-image",
    name: "Z-Image Turbo",
    kind: "image",
    diagramId: "family-z-image",
    summary:
      "8 ステップで描ける軽くて速い新しい系統。日本語のプロンプトも通じる。",
    intro:
      "Z-Image Turbo は Alibaba の Tongyi-MAI チームのモデルで、6B（60 億パラメーター）と比較的小さく、8 ステップほどで写真のような画像を描けます。テキストエンコーダーに Qwen3 4B を使うため、日本語や中国語のプロンプトも理解します。ComfyUI の公式テンプレートでも、最初に試すモデルとして先頭に並んでいます。",
    diagramTitle: "Z-Image Turbo のワークフロー",
    diagramDescription:
      "Load Diffusion Model・Load CLIP（type は lumina2）・Load VAE で読み、MODEL を ModelSamplingAuraFlow（shift 3）に通す。ネガティブは ConditioningZeroOut、KSampler は steps 8・cfg 1.0・res_multistep・simple（公式テンプレート Z-Image-Turbo）。",
    facts: [
      { label: "開発元", value: "Alibaba（Tongyi-MAI）" },
      { label: "公開", value: "2025 年 11 月" },
      { label: "標準の大きさ", value: "1024 × 1024" },
      { label: "読み方", value: "Load Diffusion Model・Load CLIP・Load VAE" },
    ],
    points: [
      "Load Diffusion Model（z_image_turbo）・Load CLIP（qwen_3_4b、type は lumina2）・Load VAE（ae、FLUX と同じもの）で読みます。",
      "MODEL は ModelSamplingAuraFlow（shift 3）を通し、ネガティブは ConditioningZeroOut でゼロにします。",
      "KSampler は steps 8・cfg 1.0・res_multistep・simple にします。少ないステップで描くよう学習した（蒸留した）版なので、ステップと cfg は上げません。",
    ],
    files: [
      {
        file: "z_image_turbo_bf16.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model",
      },
      {
        file: "qwen_3_4b.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
      { file: "ae.safetensors", folder: "models/vae/", node: "Load VAE" },
    ],
    settings: [
      { name: "大きさ", value: "1024 × 1024 前後" },
      { name: "steps", value: "8" },
      { name: "cfg", value: "1.0" },
      { name: "shift", value: "3", note: "ModelSamplingAuraFlow" },
      { name: "sampler / scheduler", value: "res_multistep・simple" },
    ],
    tips: [
      "Turbo ではない元の版（Z-Image）もあり、そちらはネガティブを使い、25 ステップ・cfg 4 前後で描きます。",
      "VAE の ae.safetensors は FLUX.1 と同じファイルです。すでにあれば入れ直す必要はありません。",
    ],
    topics: ["model-families", "model-folders", "steps", "cfg"],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：Z-Image Turbo",
        url: "https://docs.comfy.org/tutorials/image/z-image/z-image-turbo",
      },
      {
        label: "Comfy-Org/z_image_turbo（Hugging Face）",
        url: "https://huggingface.co/Comfy-Org/z_image_turbo",
      },
    ],
    compare: {
      loader: "Load Diffusion Model＋Load CLIP＋Load VAE",
      text: "ポジティブのみ（ネガティブは ZeroOut）",
      latent: "EmptySD3LatentImage",
      sampler: "ModelSamplingAuraFlow＋KSampler・8 歩・cfg 1.0",
    },
  },
  // ------------------------------------------------------------------ 動画
  {
    slug: "wan-t2v",
    name: "Wan T2V（テキストから動画）",
    kind: "video",
    group: "Wan",
    diagramId: "family-wan-t2v",
    summary:
      "Wan 2.2 14B。2 つのモデルを KSampler (Advanced) 2 台で前半・後半に分けて使う。",
    intro:
      "Wan は Alibaba の動画生成モデルで、手元の PC で動く動画モデルの中心的な存在です。ここでは Wan 2.2 の 14B（140 億パラメーター）で図にしました。2.2 の 14B は、ノイズの多い前半を描く「高ノイズ用」と、仕上げの後半を描く「低ノイズ用」の 2 つのモデルに分かれていて、KSampler (Advanced) を 2 台つないで受け渡します。",
    diagramTitle: "Wan 2.2（14B）テキストから動画のワークフロー",
    diagramDescription:
      "高ノイズ用と低ノイズ用のモデルを ModelSamplingSD3（shift 5.0）に通し、KSampler (Advanced) 2 台で 20 歩のうち 0〜10 歩と 10 歩〜最後に分けて描く。640 × 640・81 コマ・16 fps（公式テンプレート Wan2.2 14B Text to Video）。",
    facts: [
      { label: "開発元", value: "Alibaba（Wan チーム）" },
      { label: "公開", value: "2025 年 7 月（Wan 2.2）" },
      {
        label: "標準の大きさ",
        value: "640 × 640・81 コマ（16 fps で約 5 秒）",
      },
      {
        label: "読み方",
        value: "Load Diffusion Model × 2・Load CLIP・Load VAE",
      },
    ],
    points: [
      "Load Diffusion Model を 2 つ置き、高ノイズ用（high_noise）と低ノイズ用（low_noise）を読みます。それぞれ ModelSamplingSD3（shift 5.0）に通します。",
      "白紙は EmptyHunyuanLatentVideo（幅・高さ・length＝コマ数）で作ります。KSampler の代わりに KSampler (Advanced) を 2 台使い、1 段目は 0〜10 歩でノイズを残して渡し、2 段目が 10 歩から最後までを仕上げます。",
      "VAE Decode でコマの並び（IMAGE）にし、Create Video（16 fps）で動画にまとめ、Save Video で保存します。",
    ],
    files: [
      {
        file: "wan2.2_t2v_high_noise_14B_fp8_scaled.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model（1 つ目）",
      },
      {
        file: "wan2.2_t2v_low_noise_14B_fp8_scaled.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model（2 つ目）",
      },
      {
        file: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
      {
        file: "wan_2.1_vae.safetensors",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      {
        name: "大きさ・コマ数",
        value: "640 × 640・81 コマ",
        note: "コマ数は「秒数 × 16 ＋ 1」",
      },
      { name: "steps", value: "20（10 歩ずつ）" },
      { name: "cfg", value: "3.5" },
      { name: "shift", value: "5.0", note: "ModelSamplingSD3。2 つとも" },
      { name: "sampler / scheduler", value: "euler・simple" },
      {
        name: "4 ステップ版",
        value: "LightX2V の LoRA で steps 4（2 歩ずつ）・cfg 1.0",
        note: "LoraLoaderModelOnly を各モデルの後ろに挟む",
      },
    ],
    tips: [
      "ネガティブの既定の文は中国語です（色調艳丽，过曝…）。Wan は中国語のネガティブで学習されているため、そのまま使います。",
      "メモリが少ないときは、1 つのモデルで動く Wan 2.2 5B（TI2V）の公式テンプレートもあります。こちらは KSampler 1 台・1280 × 704・24 fps で、VAE が wan2.2_vae になります。",
      "1 段目と 2 段目の steps・cfg・seed はそろえます。end_at_step と start_at_step の境目（10）も合わせます。",
    ],
    topics: ["custom-sampling", "steps", "noise-and-seed", "model-folders"],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：Wan2.2",
        url: "https://docs.comfy.org/tutorials/video/wan/wan2_2",
      },
      {
        label: "Comfy-Org/Wan_2.2_ComfyUI_Repackaged（Hugging Face）",
        url: "https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged",
      },
    ],
    compare: {
      loader: "Load Diffusion Model × 2＋Load CLIP＋Load VAE",
      text: "CLIP Text Encode × 2（中国語のネガティブ）",
      latent: "EmptyHunyuanLatentVideo",
      sampler: "KSampler (Advanced) × 2・cfg 3.5",
    },
  },
  {
    slug: "wan-i2v",
    name: "Wan I2V（画像から動画）",
    kind: "video",
    group: "Wan",
    diagramId: "family-wan-i2v",
    summary:
      "最初のコマにする画像を WanImageToVideo で条件と潜在動画に織り込む。",
    intro:
      "画像から動画（I2V）は、手持ちの画像を最初のコマにして、その続きを動かします。テキストから動画の形に WanImageToVideo を 1 つ挟み、画像を条件と潜在動画の両方に織り込みます。モデルは I2V 用の高ノイズ用・低ノイズ用の 2 つで、2 段がけはテキストから動画と同じです。",
    diagramTitle: "Wan 2.2（14B）画像から動画のワークフロー",
    diagramDescription:
      "ポジティブ・ネガティブ・VAE・最初のコマの画像を WanImageToVideo に入れ、出てきた positive・negative・潜在動画を 2 台の KSampler (Advanced) へ入れる。640 × 640・81 コマ・16 fps（公式テンプレート Wan2.2 14B Image to Video）。",
    facts: [
      { label: "開発元", value: "Alibaba（Wan チーム）" },
      { label: "公開", value: "2025 年 7 月（Wan 2.2）" },
      {
        label: "標準の大きさ",
        value: "640 × 640・81 コマ（16 fps で約 5 秒）",
      },
      {
        label: "読み方",
        value: "Load Diffusion Model × 2・Load CLIP・Load VAE",
      },
    ],
    points: [
      "Load Image で最初のコマにする画像を読み、WanImageToVideo の start_image へつなぎます。",
      "CLIP Text Encode の 2 つの条件と VAE も WanImageToVideo に入れ、そこから出る positive・negative・latent を KSampler (Advanced) へつなぎます（白紙の潜在動画のノードは使いません）。",
      "モデルは I2V 用（wan2.2_i2v_…）の 2 つに替えます。2 段がけ・shift・steps・cfg はテキストから動画と同じです。",
    ],
    files: [
      {
        file: "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model（1 つ目）",
      },
      {
        file: "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model（2 つ目）",
      },
      {
        file: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
      {
        file: "wan_2.1_vae.safetensors",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      {
        name: "大きさ・コマ数",
        value: "640 × 640・81 コマ",
        note: "元の画像の縦横比に合わせるとよい",
      },
      { name: "steps", value: "20（10 歩ずつ）" },
      { name: "cfg", value: "3.5" },
      { name: "shift", value: "5.0", note: "ModelSamplingSD3。2 つとも" },
      { name: "sampler / scheduler", value: "euler・simple" },
    ],
    tips: [
      "Wan 2.1 の I2V では、Load CLIP Vision（clip_vision_h）と CLIP Vision Encode で画像の特徴を取り出し、WanImageToVideo の clip_vision_output へつないでいました。2.2 の公式テンプレートではつなぎません。",
      "プロンプトには「何がどう動くか」を書きます。画像に写っているものを書き直す必要はありません。",
    ],
    topics: ["img2img", "custom-sampling", "model-folders"],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：Wan2.2",
        url: "https://docs.comfy.org/tutorials/video/wan/wan2_2",
      },
      {
        label: "ComfyUI 公式ドキュメント：Wan Video（2.1）",
        url: "https://docs.comfy.org/tutorials/video/wan/wan-video",
      },
    ],
    compare: {
      loader: "Load Diffusion Model × 2＋Load CLIP＋Load VAE",
      text: "CLIP Text Encode × 2 → WanImageToVideo",
      latent: "WanImageToVideo（画像入り）",
      sampler: "KSampler (Advanced) × 2・cfg 3.5",
    },
  },
  {
    slug: "hunyuan-video",
    name: "Hunyuan Video",
    kind: "video",
    diagramId: "family-hunyuan-video",
    summary:
      "KSampler を部品に分けた SamplerCustomAdvanced で組む。FluxGuidance を使う。",
    intro:
      "HunyuanVideo は Tencent の動画生成モデルです。公式テンプレートは KSampler の代わりに、ノイズ（RandomNoise）・ガイダー（BasicGuider）・サンプラー（KSamplerSelect）・予定表（BasicScheduler）を別々のノードで作り、SamplerCustomAdvanced に集めます。KSampler の中身が見える形なので、サンプリングの仕組みの復習にもなります。",
    diagramTitle: "HunyuanVideo のワークフロー",
    diagramDescription:
      "RandomNoise・BasicGuider・KSamplerSelect・BasicScheduler と白紙の潜在動画を SamplerCustomAdvanced に集める。条件は FluxGuidance（6.0）を通し、MODEL は ModelSamplingSD3（shift 7.0）を通す。848 × 480・73 コマ・24 fps（公式テンプレート Hunyuan Video）。",
    facts: [
      { label: "開発元", value: "Tencent" },
      { label: "公開", value: "2024 年 12 月（1.5 は 2025 年 11 月）" },
      {
        label: "標準の大きさ",
        value: "848 × 480・73 コマ（24 fps で約 3 秒）",
      },
      {
        label: "読み方",
        value: "Load Diffusion Model・DualCLIPLoader・Load VAE",
      },
    ],
    points: [
      "Load Diffusion Model・DualCLIPLoader（clip_l と llava_llama3、type は hunyuan_video）・Load VAE で読みます。",
      "KSampler の代わりに、RandomNoise・BasicGuider・KSamplerSelect・BasicScheduler を SamplerCustomAdvanced に集めます。BasicGuider は cfg を使わないので、ネガティブはありません。",
      "条件は FluxGuidance（6.0）を通して BasicGuider へ、MODEL は ModelSamplingSD3（shift 7.0）を通します。最後は VAE Decode (Tiled) で区切りながら画像に戻します。",
    ],
    files: [
      {
        file: "hunyuan_video_t2v_720p_bf16.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model",
      },
      {
        file: "clip_l.safetensors / llava_llama3_fp8_scaled.safetensors",
        folder: "models/text_encoders/",
        node: "DualCLIPLoader",
      },
      {
        file: "hunyuan_video_vae_bf16.safetensors",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      {
        name: "大きさ・コマ数",
        value: "848 × 480・73 コマ",
        note: "コマ数は 4 の倍数＋1",
      },
      { name: "steps", value: "20", note: "BasicScheduler" },
      { name: "guidance", value: "6.0", note: "FluxGuidance" },
      { name: "shift", value: "7.0", note: "ModelSamplingSD3" },
      { name: "sampler / scheduler", value: "euler・simple" },
    ],
    tips: [
      "VAE Decode (Tiled) は、動画を少しずつ区切って画像に戻すノードです。普通の VAE Decode ではメモリが足りなくなることが多いため使います。",
      "HunyuanVideo 1.5 にも公式テンプレートがあります。テキストエンコーダーが Qwen2.5-VL と ByT5（type は hunyuan_video_15）になり、CFGGuider（cfg 6）でネガティブも使い、1280 × 720・121 コマで描きます。",
    ],
    topics: ["custom-sampling", "samplers-and-schedulers", "cfg", "vae-decode"],
    sources: [
      {
        label: "ComfyUI の作例：Hunyuan Video",
        url: "https://comfyanonymous.github.io/ComfyUI_examples/hunyuan_video/",
      },
      {
        label: "Comfy-Org/HunyuanVideo_1.5_repackaged（Hugging Face）",
        url: "https://huggingface.co/Comfy-Org/HunyuanVideo_1.5_repackaged",
      },
    ],
    compare: {
      loader: "Load Diffusion Model＋DualCLIPLoader＋Load VAE",
      text: "ポジティブのみ → FluxGuidance",
      latent: "EmptyHunyuanLatentVideo",
      sampler: "SamplerCustomAdvanced（BasicGuider）",
    },
  },
  {
    slug: "mochi",
    name: "Mochi",
    kind: "video",
    diagramId: "family-mochi",
    summary:
      "形は画像の FLUX とほぼ同じ。白紙を EmptyMochiLatentVideo で作る。",
    intro:
      "Mochi（Mochi 1）は Genmo の動画生成モデルです。ワークフローの形は画像の系統とほとんど同じで、普通の KSampler で描けます。違うのは、白紙の潜在動画を EmptyMochiLatentVideo で作ることと、最後に複数のコマを動画（アニメ WebP）として保存することです。動画のワークフローの入門に向いています。",
    diagramTitle: "Mochi のワークフロー",
    diagramDescription:
      "Load Diffusion Model・Load CLIP（type は mochi）・Load VAE で読み、EmptyMochiLatentVideo（848 × 480・37 コマ）を KSampler（steps 30・cfg 4.5）で描いて、Save Animated WEBP（24 fps）で保存する（ComfyUI の公式の作例）。",
    facts: [
      { label: "開発元", value: "Genmo" },
      { label: "公開", value: "2024 年 10 月（Mochi 1 preview）" },
      { label: "標準の大きさ", value: "848 × 480・37 コマ" },
      { label: "読み方", value: "Load Diffusion Model・Load CLIP・Load VAE" },
    ],
    points: [
      "Load Diffusion Model（mochi_preview）・Load CLIP（t5xxl、type は mochi）・Load VAE（mochi_vae）で読みます。",
      "Empty Latent Image の代わりに EmptyMochiLatentVideo（幅・高さ・length＝コマ数）で白紙を作ります。KSampler はそのまま使えます（steps 30・cfg 4.5・euler・simple）。",
      "VAE Decode で 37 枚の画像にし、Save Animated WEBP で 1 本の動くファイルとして保存します。",
    ],
    files: [
      {
        file: "mochi_preview_bf16.safetensors",
        folder: "models/diffusion_models/",
        node: "Load Diffusion Model",
      },
      {
        file: "t5xxl_fp16.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
      {
        file: "mochi_vae.safetensors",
        folder: "models/vae/",
        node: "Load VAE",
      },
    ],
    settings: [
      {
        name: "大きさ・コマ数",
        value: "848 × 480・37 コマ",
        note: "コマ数は 6 の倍数＋1",
      },
      { name: "steps", value: "30" },
      { name: "cfg", value: "4.5" },
      { name: "sampler / scheduler", value: "euler・simple" },
      {
        name: "保存",
        value: "Save Animated WEBP・24 fps",
        note: "Create Video＋Save Video で mp4 にもできる",
      },
    ],
    tips: [
      "すべて入りの mochi_preview_fp8_scaled.safetensors を models/checkpoints/ に置けば、Load Checkpoint 1 つでも読めます。",
      "Mochi は今の公式テンプレート一覧には入っていません。作例（ComfyUI_examples）の画像をドラッグするとワークフローが開きます。",
    ],
    topics: ["model-folders", "save-and-preview", "use-existing-workflows"],
    sources: [
      {
        label: "ComfyUI の作例：Mochi",
        url: "https://comfyanonymous.github.io/ComfyUI_examples/mochi/",
      },
    ],
    compare: {
      loader: "Load Diffusion Model＋Load CLIP＋Load VAE",
      text: "CLIP Text Encode × 2（ネガティブは空）",
      latent: "EmptyMochiLatentVideo",
      sampler: "KSampler・cfg 4.5",
    },
  },
  {
    slug: "ltx-video",
    name: "LTX-Video",
    kind: "video",
    diagramId: "family-ltx-video",
    summary:
      "速く描ける動画モデル。LTXVConditioning と専用の予定表（LTXVScheduler）を使う。",
    intro:
      "LTX-Video は Lightricks の動画生成モデルで、ほかの動画モデルより速く描けるのが特長です。今の主力は音声も一緒に作る LTX-2 系ですが、ワークフローがとても大きいため、図は形の分かりやすい 0.9 系の公式テンプレートで描きました。条件にフレームレートを書き込む LTXVConditioning と、コマ数に合わせて予定表を作る LTXVScheduler が特徴です。",
    diagramTitle: "LTX-Video のワークフロー（0.9 系）",
    diagramDescription:
      "条件を LTXVConditioning（25 fps）に通し、SamplerCustom に KSamplerSelect のサンプラーと LTXVScheduler の予定表を入れる。768 × 512・97 コマ・cfg 3.0（公式テンプレート LTX-Video Text to Video）。",
    facts: [
      { label: "開発元", value: "Lightricks" },
      {
        label: "公開",
        value: "2024 年 11 月（0.9）、2026 年（LTX-2・LTX-2.3）",
      },
      { label: "標準の大きさ", value: "768 × 512・97 コマ（0.9）" },
      { label: "読み方", value: "Load Checkpoint＋Load CLIP" },
    ],
    points: [
      "Load Checkpoint で LTX-Video のチェックポイントを読み、テキストエンコーダーは Load CLIP（t5xxl、type は ltxv）で別に読みます。",
      "ポジティブとネガティブを LTXVConditioning（frame_rate 25）に通してから SamplerCustom へつなぎます。",
      "白紙は EmptyLTXVLatentVideo で作り、同じものを LTXVScheduler にも入れて予定表を作ります。SamplerCustom は KSamplerSelect のサンプラーとその予定表で描きます。",
    ],
    files: [
      {
        file: "ltx-video-2b-v0.9.safetensors",
        folder: "models/checkpoints/",
        node: "Load Checkpoint",
      },
      {
        file: "t5xxl_fp16.safetensors",
        folder: "models/text_encoders/",
        node: "Load CLIP",
      },
    ],
    settings: [
      {
        name: "大きさ・コマ数",
        value: "768 × 512・97 コマ",
        note: "コマ数は 8 の倍数＋1",
      },
      { name: "steps", value: "30", note: "LTXVScheduler" },
      { name: "cfg", value: "3.0", note: "SamplerCustom" },
      { name: "frame_rate", value: "25", note: "LTXVConditioning" },
      { name: "sampler", value: "euler", note: "KSamplerSelect" },
    ],
    tips: [
      "LTX-2.3 の公式テンプレートは、音声も一緒に作る 2 段がけの大きなワークフローです。テキストエンコーダーが Gemma 3（LTXAVTextEncoderLoader）になり、映像と音声の潜在を LTXVConcatAVLatent でまとめて描き、最後に別々に戻します。ファイルの合計は 40 GB を超えます。",
      "LTX-2 系を使うときは、図の形（LTXVConditioning・SamplerCustom の仲間・専用の白紙）を手がかりに、公式テンプレートを開いて読み進めると分かりやすくなります。",
    ],
    topics: [
      "custom-sampling",
      "samplers-and-schedulers",
      "use-existing-workflows",
    ],
    sources: [
      {
        label: "ComfyUI 公式ドキュメント：LTX-Video",
        url: "https://docs.comfy.org/tutorials/video/ltxv",
      },
      {
        label: "Comfy-Org/workflow_templates（公式テンプレート）",
        url: "https://github.com/Comfy-Org/workflow_templates",
      },
    ],
    compare: {
      loader: "Load Checkpoint＋Load CLIP",
      text: "CLIP Text Encode × 2 → LTXVConditioning",
      latent: "EmptyLTXVLatentVideo",
      sampler: "SamplerCustom＋LTXVScheduler・cfg 3",
    },
  },
];

export function getFamilies(kind?: FamilyKind): ModelFamily[] {
  return kind
    ? MODEL_FAMILIES.filter((family) => family.kind === kind)
    : MODEL_FAMILIES;
}

export function getFamily(slug: string): ModelFamily | undefined {
  return MODEL_FAMILIES.find((family) => family.slug === slug);
}

export function getFamilyChildren(slug: string): ModelFamily[] {
  return MODEL_FAMILIES.filter((family) => family.parent === slug);
}
