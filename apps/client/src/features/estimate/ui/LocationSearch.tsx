import { useRef, useEffect } from "react";
import { Dropdown, SearchBar } from "@solarteq/design-system";

import { useEstimateStore } from "@src/entities";
import { cm } from "@src/shared";

import { useAddressSearch } from "../lib";

export function LocationSearch() {
  const { setCurrentStep } = useEstimateStore(state => state);

  const triggerRef = useRef<HTMLDivElement>(null!);
  const dropdownButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const escLockRef = useRef<boolean>(false);

  const {
    results,
    locationSearchText,
    handleSearch,
    handleSelectLocation,
    handleInputChangeWithDebounce,
    closeDropdown,
    cancelPendingSearch,
  } = useAddressSearch();

  // 드롭다운이 열릴 때마다 ref 배열 초기화
  useEffect(() => {
    dropdownButtonRefs.current = [];
  }, [results.length]);

  return (
    <>
      <img src="/logo/solarteq/wide-logo.png" alt="로고" />
      <SearchBar ref={triggerRef}>
        <SearchBar.Title>위치 검색</SearchBar.Title>
        <SearchBar.Input
          placeholder="서울시청, 광명 이케아, 시흥 웨이브 파크"
          value={locationSearchText}
          onChange={e => {
            handleInputChangeWithDebounce((e.target as HTMLInputElement).value);
          }}
          onClick={e => {
            handleInputChangeWithDebounce((e.target as HTMLInputElement).value);
          }}
          onCompositionEnd={e => {
            // IME 조합이 끝났을 때 최종 값을 다시 설정
            handleInputChangeWithDebounce((e.target as HTMLInputElement).value);
          }}
          onKeyDown={e => {
            // ESC: 드롭다운만 닫기
            if (e.key === "Escape") {
              if (escLockRef.current) {
                return; // esc 이벤트 재진입 방지
              }
              escLockRef.current = true;

              e.preventDefault();
              e.stopPropagation();

              const target = e.currentTarget as HTMLInputElement;
              const cursorPos = target.selectionStart || 0;

              closeDropdown();

              // 상태 업데이트로 리렌더가 일어날 수 있으니 다음 tick에 커서 복원
              queueMicrotask(() => {
                try {
                  // setLocationSearchText(target.value);
                  target.focus();
                  // 디바운스 취소
                  cancelPendingSearch();
                  target.setSelectionRange(cursorPos, cursorPos);
                } finally {
                  escLockRef.current = false; // 잠금 해제
                }
              });
              return;
            }

            // IME 입력 중에는 키 이벤트 무시
            if (e.nativeEvent.isComposing) {
              return;
            }

            // 아래 화살표 키를 누르면 드롭다운으로 포커스 이동
            if (e.key === "ArrowDown" && results.length > 0) {
              e.preventDefault();
              const firstButton = dropdownButtonRefs.current[0];
              if (firstButton) {
                firstButton.focus();
              }
            }
            // 엔터 키를 눌렀을 때만 검색 실행
            else if (e.key === "Enter") {
              e.preventDefault(); // 폼 제출 방지
              const query = locationSearchText.trim();

              if (query.length >= 2) {
                // 디바운스 취소 후 드롭다운 닫고 검색 실행
                cancelPendingSearch();
                closeDropdown();
                void handleSearch(query);
              }
            }
          }}
        />
      </SearchBar>
      {results.length > 0 && (
        <>
          <Dropdown
            anchorRef={triggerRef}
            placement="bottom"
            offset={4}
            closeOnOutsideClick
            closeOnEscape={false} // 커스텀 핸들링을 위해 비활성화
            onClose={closeDropdown} // 외부 클릭 시 상태 정리
          >
            <Dropdown.Content
              className={cm(
                "flex flex-col items-start",
                "py-[8px]",
                "rounded-[8px] border-0 bg-white",
                "shadow-lg"
              )}
            >
              {results.slice(0, 5).map((result, index) => (
                <button
                  ref={el => {
                    dropdownButtonRefs.current[index] = el;
                  }}
                  key={result.id}
                  className={cm(
                    "focus:bg-neutral-actived outline-none",
                    "hover:bg-neutral-hovered active:bg-neutral-actived",
                    "w-full px-[16px] py-[10px]",
                    "flex items-start justify-start text-left"
                  )}
                  onClick={() => {
                    handleSelectLocation(result);
                    setCurrentStep(2); // 그리기 모드(스텝 2)로 전환
                  }}
                  onKeyDown={e => {
                    // 위 화살표: 이전 항목으로 이동
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const prevIndex = index - 1;
                      if (prevIndex >= 0) {
                        const prevButton =
                          dropdownButtonRefs.current[prevIndex];
                        if (prevButton) {
                          prevButton.focus();
                        }
                      } else {
                        // 첫 항목에서 위 화살표를 누르면 인풋으로 포커스 이동
                        const input =
                          triggerRef.current?.querySelector("input");
                        if (input) {
                          input.focus();
                        }
                      }
                    }
                    // 아래 화살표: 다음 항목으로 이동
                    else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      const nextIndex = index + 1;
                      if (nextIndex < results.length && nextIndex < 5) {
                        const nextButton =
                          dropdownButtonRefs.current[nextIndex];
                        if (nextButton) {
                          nextButton.focus();
                        }
                      }
                    }
                    // ESC: 드롭다운만 닫고 인풋으로 포커스 이동
                    else if (e.key === "Escape") {
                      // IME 입력 중에는 무시
                      if (e.nativeEvent.isComposing) {
                        return;
                      }
                      e.preventDefault();
                      closeDropdown();
                      const input = triggerRef.current?.querySelector("input");
                      if (input) {
                        input.focus();
                      }
                    }
                  }}
                >
                  <span className="body1 text-font-primary block w-full truncate">
                    {result.name}
                  </span>
                </button>
              ))}
            </Dropdown.Content>
          </Dropdown>
        </>
      )}
    </>
  );
}
