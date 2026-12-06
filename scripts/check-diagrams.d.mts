/** makezu の検査スクリプトの場所 */
export declare function checkerPath(): string;
/** 検査対象の SVG（絶対パス） */
export declare function diagramFiles(): string[];
/** 検査を実行する。図が1枚も無ければ ok */
export declare function runCheck(): { ok: boolean; output: string; files: string[] };
