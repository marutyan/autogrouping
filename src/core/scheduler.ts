// キー単位で遅延実行をデバウンスしつつ、同一キーの非同期処理が重ならないよう直列化するスケジューラー。
// タブやウィンドウに対する連続イベントを1回にまとめ、実行中の処理完了後に次の処理へ進めるために用いる。
export class KeyedScheduler<Key> {
  readonly #timers = new Map<Key, ReturnType<typeof setTimeout>>();
  readonly #chains = new Map<Key, Promise<void>>();

  // 指定キーの未発火タイマーを置き換え、delayMs 後に非同期タスクを直列チェーンへ積む。
  schedule(key: Key, delayMs: number, task: () => Promise<void>): void {
    this.cancel(key);
    const timer = setTimeout(() => {
      this.#timers.delete(key);
      const previous = this.#chains.get(key) ?? Promise.resolve();
      const next = previous
        .catch(() => undefined)
        .then(task)
        .finally(() => {
          if (this.#chains.get(key) === next) this.#chains.delete(key);
        });
      this.#chains.set(key, next);
    }, delayMs);
    this.#timers.set(key, timer);
  }

  // 指定キーの待機中タイマーを解除する。
  cancel(key: Key): void {
    const timer = this.#timers.get(key);
    if (timer) clearTimeout(timer);
    this.#timers.delete(key);
  }

  // すべてのキーの待機中タイマーを一括解除する。
  cancelAll(): void {
    for (const timer of this.#timers.values()) clearTimeout(timer);
    this.#timers.clear();
  }
}

// 同じインスタンスに渡された非同期処理を、キーごとに1つずつ実行するミューテックス。
// グループの作成・追加（TabEvaluator）と整列（TabSorter）が、それぞれ別のインスタンスでウィンドウ単位に使う。
// 両者の間は排他しない。
export class KeyedMutex<Key> {
  readonly #tails = new Map<Key, Promise<void>>();

  // 指定キーの先行処理が終わるまで待ち、task を排他的に実行して結果を返す。
  async run<T>(key: Key, task: () => Promise<T>): Promise<T> {
    const previous = this.#tails.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    this.#tails.set(key, tail);
    await previous;
    try {
      return await task();
    } finally {
      release();
      if (this.#tails.get(key) === tail) this.#tails.delete(key);
    }
  }
}
