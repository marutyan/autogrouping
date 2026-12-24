// Split View の所属を表す splitViewId を任意項目として持つタブの型。
// この項目がない旧版の Chrome（120 など）でも、有無を確かめてから参照するために使う。
export interface SplitViewAwareTab extends chrome.tabs.Tab {
  splitViewId?: number;
}

// タブが Chrome Split View に属しているかを機能検出で判定する。
// splitViewId が未定義または -1 の場合は非 Split View（Chrome 120 等の旧版を含む）として扱う。
export function isSplitViewTab(tab: chrome.tabs.Tab): boolean {
  const splitViewId = (tab as SplitViewAwareTab).splitViewId;
  return typeof splitViewId === "number" && splitViewId !== -1;
}

// tabs.onUpdated の changeInfo から splitViewId の変更値を取り出す。
// Split View への出入りをイベント単位で検知するために用いる。
export function changedSplitViewId(changeInfo: unknown): number | undefined {
  if (typeof changeInfo !== "object" || changeInfo === null || !("splitViewId" in changeInfo)) {
    return undefined;
  }

  const value = (changeInfo as { splitViewId?: unknown }).splitViewId;
  return typeof value === "number" ? value : undefined;
}
