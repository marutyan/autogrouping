import type { ExtensionSettings, OwnedGroup, TabStateRecord } from "../core/types";
import { loadSettings } from "../storage/settings-repository";

// chrome.storage.session に置くタブ状態の保存キー。
const TAB_STATES_KEY = "tabStates";
// chrome.storage.session に置く所有グループ記録の保存キー。TabSorter もこのキーの変更を監視する。
const OWNED_GROUPS_KEY = "ownedGroups";
// chrome.storage.local に置く、過去にグループを作成したルールIDの保存キー。
// ブラウザ再起動後に、未所有グループを引き取ってよいか判断する根拠として残す。
const KNOWN_OWNED_RULE_IDS_KEY = "knownOwnedRuleIds";

/**
 * backgroundが使う保存領域の窓口。設定の読み込みと、タブ状態・所有グループ・作成実績の読み書きを担当する。
 * 書き込みを直列化し、連続した保存の順序が入れ替わって古い内容が残ることを防ぐ。
 */
export class ExtensionStorage {
  #writeChain: Promise<void> = Promise.resolve();

  /** 前の書き込みの完了後に次を実行する。前の失敗は後続の書き込みを止めない。 */
  #enqueueWrite(write: () => Promise<void>): Promise<void> {
    const next = this.#writeChain.catch(() => undefined).then(write);
    this.#writeChain = next;
    return next;
  }

  /** 検証済みの設定を storage.sync から読み込む。 */
  async getSettings(): Promise<ExtensionSettings> {
    return loadSettings();
  }

  /** タブIDをキーとする状態記録を読み込む。未保存なら空のMapを返す。 */
  async getTabStates(): Promise<Map<number, TabStateRecord>> {
    const data = await chrome.storage.session.get(TAB_STATES_KEY);
    const entries = Array.isArray(data[TAB_STATES_KEY]) ? data[TAB_STATES_KEY] : [];
    return new Map(entries as [number, TabStateRecord][]);
  }

  /** 呼び出し時点の全タブ状態を写し取り、書き込みの順番待ちに加える。 */
  async setTabStates(states: Map<number, TabStateRecord>): Promise<void> {
    const snapshot = [...states.entries()];
    await this.#enqueueWrite(() => chrome.storage.session.set({ [TAB_STATES_KEY]: snapshot }));
  }

  /** グループIDをキーとする所有記録を読み込む。未保存なら空のMapを返す。 */
  async getOwnedGroups(): Promise<Map<number, OwnedGroup>> {
    const data = await chrome.storage.session.get(OWNED_GROUPS_KEY);
    const entries = Array.isArray(data[OWNED_GROUPS_KEY]) ? data[OWNED_GROUPS_KEY] : [];
    return new Map(entries as [number, OwnedGroup][]);
  }

  /** 呼び出し時点の全所有記録を写し取り、書き込みの順番待ちに加える。 */
  async setOwnedGroups(groups: Map<number, OwnedGroup>): Promise<void> {
    const snapshot = [...groups.entries()];
    await this.#enqueueWrite(() => chrome.storage.session.set({ [OWNED_GROUPS_KEY]: snapshot }));
  }

  /** 過去にグループを作成したルールIDの集合を読み込む。 */
  async getKnownOwnedRuleIds(): Promise<Set<string>> {
    const data = await chrome.storage.local.get(KNOWN_OWNED_RULE_IDS_KEY);
    const values = Array.isArray(data[KNOWN_OWNED_RULE_IDS_KEY])
      ? data[KNOWN_OWNED_RULE_IDS_KEY]
      : [];
    return new Set(values.filter((value): value is string => typeof value === "string"));
  }

  /** グループを作成したルールIDを追記する。読み直しから保存までを一つの書き込みとして直列化する。 */
  async addKnownOwnedRuleId(ruleId: string): Promise<void> {
    await this.#enqueueWrite(async () => {
      const data = await chrome.storage.local.get(KNOWN_OWNED_RULE_IDS_KEY);
      const values = Array.isArray(data[KNOWN_OWNED_RULE_IDS_KEY])
        ? data[KNOWN_OWNED_RULE_IDS_KEY]
        : [];
      const known = new Set(values.filter((value): value is string => typeof value === "string"));
      known.add(ruleId);
      await chrome.storage.local.set({ [KNOWN_OWNED_RULE_IDS_KEY]: [...known].sort() });
    });
  }
}
