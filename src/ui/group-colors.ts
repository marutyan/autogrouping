import type { GroupColor } from "../core/types";

// 色選択に並べるChromeのグループ色の一覧。配列の順序がそのまま表示順になる。
export const GROUP_COLORS: GroupColor[] = [
  "grey",
  "blue",
  "red",
  "yellow",
  "green",
  "pink",
  "purple",
  "cyan",
  "orange",
];

// グループ色と、style.cssで定義したCSSカスタムプロパティの対応表。
// 配色の定義をstyle.cssの一か所に置き、ライト/ダーク両モードで適切な色を適用するために使う。
export const GROUP_COLOR_HEX: Record<GroupColor, string> = {
  grey: "var(--group-grey)",
  blue: "var(--group-blue)",
  red: "var(--group-red)",
  yellow: "var(--group-yellow)",
  green: "var(--group-green)",
  pink: "var(--group-pink)",
  purple: "var(--group-purple)",
  cyan: "var(--group-cyan)",
  orange: "var(--group-orange)",
};
