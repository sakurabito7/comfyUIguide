import type { Diagram, DiagramCollection } from '../lib/diagram';

/** SVG文字列から1枚ぶんの図の定義を作る。不正な属性があれば例外を投げる。 */
export declare function parseDiagram(svg: string, diagramId?: string): Diagram;

/** public/assets/*-flow-ja.svg をすべて読み込んで解析する。 */
export declare function loadDiagrams(): DiagramCollection;

export declare const ASSETS_DIR: string;
export declare const OUT_PATH: string;

/** data-section の許可値（lib/schema.ts の SECTIONS と一致させる） */
export declare const SECTIONS: Set<string>;
