import { describe, expect, it, vi } from "vitest";

import { createHistoryManager } from "@src/features";

describe("createHistoryManager", () => {
  it("saveState 호출 시 restoreItem과 onItemAdded 호출", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const onItemAdded = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem, { onItemAdded });
    const a = { id: 1 };
    h.saveState([a]);
    expect(restoreItem).toHaveBeenCalledWith(a);
    expect(onItemAdded).toHaveBeenCalledWith(a);
  });

  it("saveState 두 번째 호출 시 기존 item에 removeItem 호출", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem);
    h.saveState([{ id: 1 }]);
    removeItem.mockClear();
    h.saveState([{ id: 2 }]);
    expect(removeItem).toHaveBeenCalled();
  });

  it("undo: 스택 없으면 no-op", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem);
    h.undo();
    expect(removeItem).not.toHaveBeenCalled();
  });

  it("undo: 이전 상태 복원 시 removeItem/onItemRemoved 후 restoreItem/onItemAdded", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const onItemRemoved = vi.fn();
    const onItemAdded = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem, {
      onItemRemoved,
      onItemAdded,
    });
    const a = { id: 1 };
    h.saveState([a]);
    onItemAdded.mockClear();
    restoreItem.mockClear();
    const b = { id: 2 };
    h.saveState([a, b]);
    h.undo();
    expect(removeItem).toHaveBeenCalled();
    expect(onItemRemoved).toHaveBeenCalled();
    expect(restoreItem).toHaveBeenCalledWith(a);
    expect(h.getCurrentState()).toEqual([a]);
  });

  it("redo: 스택 없으면 no-op", () => {
    const removeItem = vi.fn();
    const h = createHistoryManager(removeItem, vi.fn());
    h.redo();
    expect(removeItem).not.toHaveBeenCalled();
  });

  it("redo: 다음 상태 복원", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem);
    h.saveState([{ id: 1 }]);
    h.saveState([{ id: 2 }]);
    h.undo();
    restoreItem.mockClear();
    h.redo();
    expect(restoreItem).toHaveBeenCalled();
    expect(h.getCurrentState()).toHaveLength(1);
    expect(h.getCurrentState()[0]).toEqual({ id: 2 });
  });

  it("clear: items 없으면 no-op", () => {
    const removeItem = vi.fn();
    const h = createHistoryManager(removeItem, vi.fn());
    h.clear();
    expect(removeItem).not.toHaveBeenCalled();
  });

  it("clear: items 있으면 removeItem/onItemRemoved 호출 후 undo 스택에 push", () => {
    const removeItem = vi.fn();
    const restoreItem = vi.fn();
    const onItemRemoved = vi.fn();
    const h = createHistoryManager(removeItem, restoreItem, { onItemRemoved });
    h.saveState([{ id: 1 }]);
    h.clear();
    expect(removeItem).toHaveBeenCalled();
    expect(onItemRemoved).toHaveBeenCalled();
    expect(h.getCurrentState()).toEqual([]);
    expect(h.canUndo()).toBe(true);
  });

  it("canUndo/canRedo 반환값", () => {
    const h = createHistoryManager(vi.fn(), vi.fn());
    expect(h.canUndo()).toBe(false);
    expect(h.canRedo()).toBe(false);
    h.saveState([{ id: 1 }]);
    expect(h.canUndo()).toBe(true);
    h.saveState([{ id: 2 }]);
    h.undo();
    expect(h.canRedo()).toBe(true);
  });

  it("onStateChanged 호출", () => {
    const onStateChanged = vi.fn();
    const h = createHistoryManager(vi.fn(), vi.fn(), { onStateChanged });
    h.saveState([{ id: 1 }]);
    expect(onStateChanged).toHaveBeenCalledWith(true, false);
  });
});
