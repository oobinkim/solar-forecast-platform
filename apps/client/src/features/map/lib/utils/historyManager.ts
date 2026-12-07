/**
 * 제네릭 히스토리 관리자 (Undo/Redo 기능)
 */
interface HistoryManagerOptions<T> {
  readonly onStateChanged?: (canUndo: boolean, canRedo: boolean) => void;
  readonly onItemAdded?: (item: T) => void;
  readonly onItemRemoved?: (item: T) => void;
}

interface HistoryManagerControls<T> {
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly saveState: (items: T[]) => void;
  readonly getCurrentState: () => T[];
  readonly canUndo: () => boolean;
  readonly canRedo: () => boolean;
}

function createHistoryManager<T>(
  removeItem: (item: T) => void,
  restoreItem: (item: T) => void,
  options?: HistoryManagerOptions<T>
): HistoryManagerControls<T> {
  const items: T[] = [];
  const undoStack: T[][] = [];
  const redoStack: T[][] = [];

  function updateStateChanged() {
    options?.onStateChanged?.(undoStack.length > 0, redoStack.length > 0);
  }

  function saveState(newItems: T[]) {
    undoStack.push([...items]);
    redoStack.length = 0;

    // 기존 아이템들 제거
    items.forEach(removeItem);
    items.length = 0;

    // 새 아이템들 복원
    newItems.forEach(item => {
      restoreItem(item);
      items.push(item);
      options?.onItemAdded?.(item);
    });

    updateStateChanged();
  }

  function undo() {
    if (undoStack.length === 0) {
      return;
    }
    const prevState = undoStack.pop()!;
    redoStack.push([...items]);

    // 현재 상태 제거
    items.forEach(item => {
      removeItem(item);
      options?.onItemRemoved?.(item);
    });
    items.length = 0;

    // 이전 상태 복원
    prevState.forEach(item => {
      restoreItem(item);
      items.push(item);
      options?.onItemAdded?.(item);
    });

    updateStateChanged();
  }

  function redo() {
    if (redoStack.length === 0) {
      return;
    }
    const nextState = redoStack.pop()!;
    undoStack.push([...items]);

    // 현재 상태 제거
    items.forEach(item => {
      removeItem(item);
      options?.onItemRemoved?.(item);
    });
    items.length = 0;

    // 다음 상태 복원
    nextState.forEach(item => {
      restoreItem(item);
      items.push(item);
      options?.onItemAdded?.(item);
    });

    updateStateChanged();
  }

  function clear() {
    if (items.length === 0) {
      return;
    }
    undoStack.push([...items]);
    redoStack.length = 0;

    items.forEach(item => {
      removeItem(item);
      options?.onItemRemoved?.(item);
    });
    items.length = 0;

    updateStateChanged();
  }

  function getCurrentState(): T[] {
    return [...items];
  }

  function canUndo(): boolean {
    return undoStack.length > 0;
  }

  function canRedo(): boolean {
    return redoStack.length > 0;
  }

  return {
    undo,
    redo,
    clear,
    saveState,
    getCurrentState,
    canUndo,
    canRedo,
  };
}

export { createHistoryManager };
export type { HistoryManagerOptions, HistoryManagerControls };
