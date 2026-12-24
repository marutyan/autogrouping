import type { MutationKind, PendingMutation } from "./types";

// AutoGrouping 自身が実行したグループ操作（group / ungroup）をタブ単位で一時追跡する。
// 直後に届く Chrome の onUpdated イベントを自前の操作として消費し、外部変更と区別するために用いる。
export class MutationTracker {
  readonly #pending = new Map<number, PendingMutation[]>();

  constructor(private readonly now: () => number = Date.now) {}

  // 指定タブに対する自前操作を期限付きで登録する。
  begin(
    tabId: number,
    kind: MutationKind,
    ttlMs = 3000,
    expectedGroupId?: number,
  ): PendingMutation {
    this.prune();
    const mutation: PendingMutation = {
      tabId,
      kind,
      operationId: crypto.randomUUID(),
      expiresAt: this.now() + ttlMs,
      ...(expectedGroupId === undefined ? {} : { expectedGroupId }),
    };
    const list = this.#pending.get(tabId) ?? [];
    list.push(mutation);
    this.#pending.set(tabId, list);
    return mutation;
  }

  // 種別と期待グループ ID が一致する保留記録を1件消費して返す。該当しなければ undefined。
  consume(
    tabId: number,
    kind: MutationKind,
    observedGroupId?: number,
  ): PendingMutation | undefined {
    this.prune();
    const list = this.#pending.get(tabId);
    if (!list) return undefined;
    const index = list.findIndex(
      (mutation) =>
        mutation.kind === kind &&
        (mutation.expectedGroupId === undefined || mutation.expectedGroupId === observedGroupId),
    );
    if (index < 0) return undefined;
    const [mutation] = list.splice(index, 1);
    if (list.length === 0) this.#pending.delete(tabId);
    return mutation;
  }

  // 指定タブの保留記録をすべて破棄する。タブ削除時や操作失敗時の後始末に用いる。
  clear(tabId: number): void {
    this.#pending.delete(tabId);
  }

  // 有効期限を過ぎた保留記録をメモリから取り除く。
  prune(): void {
    const now = this.now();
    for (const [tabId, mutations] of this.#pending) {
      const active = mutations.filter((mutation) => mutation.expiresAt > now);
      if (active.length > 0) this.#pending.set(tabId, active);
      else this.#pending.delete(tabId);
    }
  }
}
