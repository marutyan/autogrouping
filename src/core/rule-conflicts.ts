import { matchesPattern, SITE_KEYWORD_PATTERN } from "./rule-matcher";
import type { GroupingRule } from "./types";

// 2つの有効ルール間で重複を検出したペアと、その原因となったパターン組。
export interface RuleConflict {
  firstRuleId: string;
  secondRuleId: string;
  firstPattern: string;
  secondPattern: string;
}

// 有効なルール同士を総当たりで比較し、代表 URL の照合で重複すると推定したルール組をすべて返す。
// ポップアップでの重複警告表示に用いる参考情報で、各ペアにつき最初に検出したパターン組を返す。
export function findRuleConflicts(rules: readonly GroupingRule[]): RuleConflict[] {
  const enabledRules = rules.filter((rule) => rule.enabled);
  const conflicts: RuleConflict[] = [];

  for (let firstIndex = 0; firstIndex < enabledRules.length; firstIndex += 1) {
    const firstRule = enabledRules[firstIndex];
    if (!firstRule) continue;

    for (let secondIndex = firstIndex + 1; secondIndex < enabledRules.length; secondIndex += 1) {
      const secondRule = enabledRules[secondIndex];
      if (!secondRule) continue;

      const conflict = firstConflict(firstRule, secondRule);
      if (conflict) conflicts.push(conflict);
    }
  }

  return conflicts;
}

function firstConflict(
  firstRule: GroupingRule,
  secondRule: GroupingRule,
): RuleConflict | undefined {
  for (const firstPattern of firstRule.patterns) {
    for (const secondPattern of secondRule.patterns) {
      if (!patternsOverlap(firstPattern, secondPattern)) continue;
      return {
        firstRuleId: firstRule.id,
        secondRuleId: secondRule.id,
        firstPattern,
        secondPattern,
      };
    }
  }
  return undefined;
}

// 2つのパターンが同じ URL に一致し得るかを代表 URL の相互照合で判定する。
function patternsOverlap(firstPattern: string, secondPattern: string): boolean {
  const first = firstPattern.trim();
  const second = secondPattern.trim();
  if (!first || !second) return false;
  if (first.toLowerCase() === second.toLowerCase()) return true;

  const firstSample = representativeUrl(first);
  const secondSample = representativeUrl(second);
  return (
    (firstSample !== undefined && matchesPattern(firstSample, second)) ||
    (secondSample !== undefined && matchesPattern(secondSample, first))
  );
}

// パターンから重複判定用の代表的なサンプル URL を1つ組み立てる。
// ワイルドカードやサイトキーワードを具体的な URL へ展開し、matchesPattern で相互に照合できるようにする。
function representativeUrl(pattern: string): string | undefined {
  const keyword = pattern.match(SITE_KEYWORD_PATTERN)?.[1]?.toLowerCase();
  if (keyword) return `https://${keyword}.com/`;

  const normalized = pattern.replace(/^\*:\/\//, "https://");
  const withScheme = normalized.includes("://") ? normalized : `https://${normalized}`;
  const sample = withScheme.replaceAll("*", "sample");
  try {
    return new URL(sample).toString();
  } catch {
    return undefined;
  }
}
