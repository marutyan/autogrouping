import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettings } from "../../entrypoints/popup/hooks/useSettings";
import type { ExtensionSettings, GroupingRule } from "../../src/core/types";

const rule: GroupingRule = {
  id: "a",
  name: "A",
  color: "blue",
  patterns: ["a.com/*"],
  priority: 0,
  enabled: true,
  createdAt: 1,
};

// 保存先の代わり。読み書きに時間がかかる状態を作り、同時に操作したときの順序の問題を再現する。
let stored: ExtensionSettings;

const storageDelay = () => new Promise((resolve) => setTimeout(resolve, 5));

// hookを画面なしで1回だけ描画し、返された操作用の関数を取り出す。
function renderUseSettings(): ReturnType<typeof useSettings> {
  let hook: ReturnType<typeof useSettings> | undefined;
  renderToString(
    createElement(() => {
      hook = useSettings();
      return null;
    }),
  );
  if (!hook) {
    throw new Error("useSettings was not rendered");
  }
  return hook;
}

describe("useSettings", () => {
  beforeEach(() => {
    stored = {
      enabled: true,
      newTabGracePeriodMs: 0,
      splitViewSettleDelayMs: 500,
      schemaVersion: 1,
      rules: [],
    };
    vi.stubGlobal("chrome", {
      storage: {
        sync: {
          get: async () => {
            const snapshot = structuredClone(stored);
            await storageDelay();
            return { settings: snapshot };
          },
          set: async (value: { settings: ExtensionSettings }) => {
            await storageDelay();
            stored = structuredClone(value.settings);
          },
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ルールの保存中に全体スイッチを切り替えても両方の変更が残る", async () => {
    const settings = renderUseSettings();
    await Promise.all([settings.persistRules(() => [rule]), settings.toggleEnabled()]);
    expect(stored.enabled).toBe(false);
    expect(stored.rules).toHaveLength(1);
  });

  it("全体スイッチの保存中にルールを保存しても両方の変更が残る", async () => {
    const settings = renderUseSettings();
    await Promise.all([settings.toggleEnabled(), settings.persistRules(() => [rule])]);
    expect(stored.enabled).toBe(false);
    expect(stored.rules).toHaveLength(1);
  });

  it("全体スイッチの保存に失敗しても、その後のルールの保存は続けられる", async () => {
    const settings = renderUseSettings();
    const set = vi.spyOn(chrome.storage.sync, "set").mockRejectedValueOnce(new Error("quota"));
    await expect(settings.toggleEnabled()).rejects.toThrow("quota");
    set.mockRestore();
    await settings.persistRules(() => [rule]);
    expect(stored.enabled).toBe(true);
    expect(stored.rules).toHaveLength(1);
  });
});
