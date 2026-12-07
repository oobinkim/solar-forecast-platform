import { type KeyboardEvent, useEffect, useRef, useState } from "react";

interface UseKeyboardNavigationProps<T> {
  items: T[];
  onSelect: (item: T, index: number) => void;
}

export function useKeyboardNavigation<T>({
  items,
  onSelect,
}: UseKeyboardNavigationProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (items.length === 0) return;

    const currentIndex = focusedIndex;
    let newIndex = currentIndex;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        newIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        break;
      case "ArrowUp":
        e.preventDefault();
        newIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (currentIndex >= 0 && currentIndex < items.length) {
          onSelect(items[currentIndex], currentIndex);
        }
        return;
      case "Escape":
        e.preventDefault();
        setFocusedIndex(-1);
        return;
      default:
        return;
    }

    setFocusedIndex(newIndex);
    const focusedElement = listRef.current?.children[newIndex] as HTMLElement;
    focusedElement?.focus();
  };

  const handleItemClick = (item: T, index: number) => {
    setFocusedIndex(index);
    onSelect(item, index);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFocusedIndex(-1);
  }, [items]);

  return {
    listRef,
    focusedIndex,
    handleKeyDown,
    handleItemClick,
  };
}
