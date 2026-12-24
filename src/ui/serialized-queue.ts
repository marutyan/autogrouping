// 直列に状態を更新しながら非同期タスクを順次実行するキュー。
// 前の非同期処理が完了した後の最新状態を次の更新処理へ確実に引き渡し、並行操作による状態上書きを防ぐために使うクラス。
export class SerializedQueue<T> {
  #current: T;
  #chain: Promise<void> = Promise.resolve();

  constructor(initialValue: T) {
    this.#current = initialValue;
  }

  // 最後に完了した処理の状態を返す。
  getCurrent(): T {
    return this.#current;
  }

  // 保存済み設定の読み込み後など、処理を経ずに状態を置き換える。
  setCurrent(value: T): void {
    this.#current = value;
  }

  // 処理を末尾に加え、成功したときだけ状態をnextへ進める。失敗は呼び出し元へ返し、後続の処理は続ける。
  enqueue<R>(task: (current: T) => Promise<{ next: T; result: R }>): Promise<R> {
    return new Promise<R>((resolve, reject) => {
      this.#chain = this.#chain
        .catch(() => undefined)
        .then(async () => {
          try {
            const { next, result } = await task(this.#current);
            this.#current = next;
            resolve(result);
          } catch (error) {
            reject(error);
          }
        });
    });
  }
}
