import type { GroupingRule } from "./types";

// 正規表現のメタ文字を見つけるパターン。`*` も含み、wildcardToRegExp がエスケープ後に `.*` へ戻す。
const REGEX_SPECIAL = /[\\^$.*+?()[\]{}|]/g;

// ドットを含まない単一ラベルのサイトキーワード指定（例: github や github/*）を判定する正規表現。
// ルール照合とルール重複検出の両方で同じ解釈を保つために共有する。
export const SITE_KEYWORD_PATTERN = /^([a-z0-9-]+)(?:\/\*)?$/i;

// URL に一致したルールと、一致に使われたパターン・具体度の組。
// 優先順位が同じ候補の比較や、ポップアップの一致理由表示に用いる。
export interface MatchingRuleDetail {
  rule: GroupingRule;
  pattern: string;
  specificity: number;
}

// `*` のみを任意文字列として扱うワイルドカード文字列を大文字小文字無視の正規表現へ変換する。
export function wildcardToRegExp(pattern: string): RegExp {
  const normalized = pattern.trim();
  const escaped = normalized.replace(REGEX_SPECIAL, "\\$&").replaceAll("\\*", ".*");
  return new RegExp(`^${escaped}$`, "i");
}

// パターンから `*` を除いた文字数を具体度として返す。
// 同一優先順位のルールが複数一致したときのタイブレークに用いる。
export function patternSpecificity(pattern: string): number {
  return pattern.replaceAll("*", "").length;
}

// 単一の URL が指定パターンに一致するか判定する。
// サイトキーワードはホスト名のドット区切りラベル一致で判定し、それ以外はスキーム補完後にワイルドカード照合する。
export function matchesPattern(url: string, pattern: string): boolean {
  const normalizedPattern = pattern.trim();
  if (!url || !normalizedPattern) return false;

  const siteKeyword = normalizedPattern.match(SITE_KEYWORD_PATTERN)?.[1]?.toLowerCase();
  if (siteKeyword) {
    try {
      const hostnameLabels = new URL(url).hostname.toLowerCase().split(".");
      return hostnameLabels.includes(siteKeyword);
    } catch {
      return false;
    }
  }

  const wildcardPattern = normalizedPattern.includes("://")
    ? normalizedPattern
    : `*://${normalizedPattern}`;
  return wildcardToRegExp(wildcardPattern).test(url);
}

// 有効なルール一覧から URL に一致する最優先のルールと一致詳細を決定的に選ぶ。
// priority 昇順、具体度降順、createdAt 昇順、id 辞書順の優先規則で1件に絞る。
export function findMatchingRuleDetail(
  url: string,
  rules: readonly GroupingRule[],
): MatchingRuleDetail | undefined {
  return rules
    .filter((rule) => rule.enabled)
    .flatMap((rule) =>
      rule.patterns
        .filter((pattern) => matchesPattern(url, pattern))
        .map((pattern) => ({ rule, pattern, specificity: patternSpecificity(pattern) })),
    )
    .sort((a, b) => {
      if (a.rule.priority !== b.rule.priority) return a.rule.priority - b.rule.priority;
      if (a.specificity !== b.specificity) return b.specificity - a.specificity;
      if (a.rule.createdAt !== b.rule.createdAt) return a.rule.createdAt - b.rule.createdAt;
      return a.rule.id.localeCompare(b.rule.id);
    })[0];
}

// URL に一致する最優先の有効ルールを返す。詳細情報が不要な評価処理向けの簡易窓口。
export function findMatchingRule(
  url: string,
  rules: readonly GroupingRule[],
): GroupingRule | undefined {
  return findMatchingRuleDetail(url, rules)?.rule;
}
