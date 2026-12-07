import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useKeyboardNavigation } from "@src/features";

function TestList({
  items,
  onSelect,
}: {
  items: string[];
  onSelect: (item: string, i: number) => void;
}) {
  const { listRef, handleKeyDown, handleItemClick } = useKeyboardNavigation({
    items,
    onSelect,
  });
  return (
    <div ref={listRef} onKeyDown={handleKeyDown} tabIndex={0} role="listbox">
      {items.map((x, i) => (
        <div
          key={x}
          role="option"
          tabIndex={-1}
          onClick={() => handleItemClick(x, i)}
        >
          {x}
        </div>
      ))}
    </div>
  );
}

describe("useKeyboardNavigation", () => {
  it("items가 빈 배열이면 ArrowDown/ArrowUp이 아무 동작도 하지 않는다", () => {
    const onSelect = vi.fn();
    render(<TestList items={[]} onSelect={onSelect} />);
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "ArrowDown" });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("ArrowDown은 다음 항목으로 이동한다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["a", "b", "c"]} onSelect={onSelect} />);
    const list = screen.getByRole("listbox");
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "Enter" });
    });
    expect(onSelect).toHaveBeenCalledWith("b", 1);
  });

  it("ArrowUp은 이전 항목으로 이동한다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["a", "b", "c"]} onSelect={onSelect} />);
    const list = screen.getByRole("listbox");
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowUp" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "Enter" });
    });
    expect(onSelect).toHaveBeenCalledWith("b", 1);
  });

  it("마지막에서 ArrowDown은 첫 항목으로 순환한 뒤 Enter 시 첫 항목이 선택된다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["a", "b"]} onSelect={onSelect} />);
    const list = screen.getByRole("listbox");
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "Enter" });
    });
    expect(onSelect).toHaveBeenCalledWith("a", 0);
  });

  it("Escape는 focusedIndex를 -1로 설정한다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["a", "b"]} onSelect={onSelect} />);
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Escape" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("handleItemClick은 focusedIndex를 설정하고 onSelect를 호출한다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["a", "b", "c"]} onSelect={onSelect} />);
    fireEvent.click(screen.getByText("b"));
    expect(onSelect).toHaveBeenCalledWith("b", 1);
  });

  it("Space로 현재 포커스 항목을 선택한다", () => {
    const onSelect = vi.fn();
    render(<TestList items={["x", "y"]} onSelect={onSelect} />);
    const list = screen.getByRole("listbox");
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: "ArrowDown" });
    });
    act(() => {
      fireEvent.keyDown(list, { key: " " });
    });
    expect(onSelect).toHaveBeenCalledWith("y", 1);
  });
});
