import { Divider, Loading } from "@solarteq/design-system";

import { type LocationResult, useEstimateStore } from "@src/entities";
import { cm } from "@src/shared";

import { useKeyboardNavigation } from "../lib";

export function Step1LocationList() {
  const {
    nextStep,
    locationResults,
    isLocationSearchLoading,
    hasSearchedLocation,
    setSelectedLocation,
    setLocationSearchText,
  } = useEstimateStore(state => state);

  const handleLocationSelect = (location: LocationResult) => {
    setSelectedLocation(location);
    setLocationSearchText(location.name);
    nextStep();
  };

  const { listRef, focusedIndex, handleKeyDown, handleItemClick } =
    useKeyboardNavigation<LocationResult>({
      items: locationResults,
      onSelect: handleLocationSelect,
    });

  if (!hasSearchedLocation && !isLocationSearchLoading) {
    return null;
  }

  return (
    <>
      <Divider>
        <Divider.Rectangle />
      </Divider>

      {/* 로딩 상태 표시 */}
      {isLocationSearchLoading && (
        <div className="flex h-full w-full items-center justify-center">
          <Loading appearance="outline" />
        </div>
      )}

      {/* 검색했는데 결과가 없을 때 */}
      {hasSearchedLocation &&
        !isLocationSearchLoading &&
        locationResults.length === 0 && (
          <div className="mt-[64px] flex flex-col items-center gap-[8px]">
            <span
              className={cm(
                "material-icons text-font-tertiary",
                "aspect-square h-[40px] w-[40px] !text-[40px]"
              )}
            >
              error_outline
            </span>
            <span className="text-font-tertiary subtitle1">
              검색 결과가 없습니다.
            </span>
          </div>
        )}

      {/* 검색 결과가 있을 때 */}
      {hasSearchedLocation &&
        !isLocationSearchLoading &&
        locationResults.length > 0 && (
          <section
            ref={listRef}
            role="listbox"
            aria-label="검색 결과 목록"
            className="flex h-full min-h-0 flex-col overflow-y-scroll"
            onKeyDown={handleKeyDown}
          >
            {locationResults.map((location, index) => (
              <button
                key={location.id}
                role="option"
                aria-selected={focusedIndex === index}
                tabIndex={focusedIndex === index ? 0 : -1}
                className={cm(
                  "flex flex-col items-start",
                  "px-[16px] py-[8px] outline-none",
                  "hover:bg-neutral-hovered active:bg-neutral-actived",
                  focusedIndex === index && "bg-neutral-hovered",
                  locationResults.length - 1 !== index &&
                    "border-b-line-default border-b-[1px]"
                )}
                onClick={() => handleItemClick(location, index)}
              >
                <span className="subtitle1 text-font-primary">
                  {location.name}
                </span>
                <span className="body1 text-font-secondary">
                  {location.address}
                </span>
              </button>
            ))}
          </section>
        )}
    </>
  );
}
