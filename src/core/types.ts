// Chrome API が「どのグループにも属していないタブ」を表すセンチネル値。
export const TAB_GROUP_ID_NONE = -1;

// Chrome のタブグループ API が受け付ける9色の識別子。
export type GroupColor =
  | "grey"
  | "blue"
  | "red"
  | "yellow"
  | "green"
  | "pink"
  | "purple"
  | "cyan"
  | "orange";

// 利用者が定義する自動グループ化ルール1件分の設定。
// priority の小さい順に照合され、所有グループのブラウザ上の並び順にも使われる。
export interface GroupingRule {
  id: string;
  name: string;
  color: GroupColor;
  patterns: string[];
  priority: number;
  enabled: boolean;
  createdAt: number;
}

// タブ1件に対する自動グルーピングの管理状態。
// 外部グループ保護・手動保護・Split View 保護と通常の管理状態を区別するために用いる。
export type TabManagementState =
  | "pending"
  | "managed"
  | "protected-external"
  | "protected-user"
  | "protected-split-view"
  | "ignored-pinned"
  | "unmatched";

// storage.session とメモリ上で保持するタブごとの管理状態記録。
// Split View から復帰するときに元の状態へ戻すため resumeState を併せて保持する。
export interface TabStateRecord {
  tabId: number;
  state: TabManagementState;
  updatedAt: number;
  managedRuleId?: string;
  resumeState?: Exclude<TabManagementState, "protected-split-view">;
}

// AutoGrouping が作成または引き取った Chrome タブグループの所有記録。
// 外部グループと区別して所有グループだけを操作・整列するために用いる。
export interface OwnedGroup {
  windowId: number;
  groupId: number;
  ruleId: string;
  createdAt: number;
}

// AutoGrouping 自身が Chrome タブへ発行するグループ操作の種別。
export type MutationKind = "group" | "ungroup";

// AutoGrouping が発行した直後のグループ操作を追跡するための保留記録。
// 自身の操作による onUpdated イベントを外部変更と誤認しないために用いる。
export interface PendingMutation {
  tabId: number;
  kind: MutationKind;
  operationId: string;
  expiresAt: number;
  expectedGroupId?: number;
}

// chrome.storage.sync へ保存する拡張機能全体の設定スキーマ。
export interface ExtensionSettings {
  enabled: boolean;
  newTabGracePeriodMs: number;
  splitViewSettleDelayMs: number;
  rules: GroupingRule[];
  schemaVersion: 1;
}

// 未保存時または検証失敗時にフォールバックする既定の拡張機能設定。
export const DEFAULT_SETTINGS: ExtensionSettings = {
  enabled: true,
  newTabGracePeriodMs: 0,
  splitViewSettleDelayMs: 500,
  rules: [],
  schemaVersion: 1,
};
