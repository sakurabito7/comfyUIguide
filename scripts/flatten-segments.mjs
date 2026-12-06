// ビルド後に実行する。ページ遷移で使う部分データを、ブラウザが要求する名前でも置く。
//
// Next.js は out/types/__next.types/__PAGE__.txt のようにフォルダに分けて書き出すが、
// ブラウザは /types/__next.types.__PAGE__.txt という 1 つのファイル名で取りに来る。
// 静的ホスティング（Cloudflare Pages など）はこの対応をしないので、同じ中身を点区切りの名前でも置く。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('out');
let copied = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('__next.')) {
      flatten(full, dir, entry.name);
    } else if (entry.name !== '_next') {
      walk(full);
    }
  }
}

/** segDir の下のファイル a/b.txt を、routeDir/{prefix}.a.b.txt としても置く */
function flatten(segDir, routeDir, prefix) {
  const stack = [[segDir, prefix]];
  while (stack.length > 0) {
    const [dir, name] = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push([full, `${name}.${entry.name}`]);
      } else if (entry.name.endsWith('.txt')) {
        const target = path.join(routeDir, `${name}.${entry.name}`);
        if (!fs.existsSync(target)) {
          fs.copyFileSync(full, target);
          copied += 1;
        }
      }
    }
  }
}

walk(ROOT);
console.log(`flatten-segments: ${copied} 個の部分データを点区切りの名前でも置きました`);
