import { useState, useCallback, useRef, useEffect } from "react";

import { type LocationResult, useEstimateStore } from "@src/entities";

import { getSearchAddress } from "../api";

const MIN_SEARCH_LENGTH = 2;

/**
 * 주소 검색 관련 로직을 처리하는 커스텀 훅
 */
export function useAddressSearch() {
  // 드롭다운용 결과 (로컬 상태)
  const [dropdownResults, setDropdownResults] = useState<LocationResult[]>([]);
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [isLocationSearchLoading, setIsLocationSearchLoading] = useState(false);

  // 디바운싱을 위한 ref
  const debounceTimerRef = useRef<number | undefined>(undefined);

  const {
    locationSearchText,
    setLocationResults,
    setSelectedLocation,
    setLocationSearchText,
    setHasSearchedLocation,
    hasUserSelected,
    setHasUserSelected,
  } = useEstimateStore(state => state);

  /**
   * 통합된 주소 검색 함수
   */
  const searchAddress = useCallback(
    async (
      query: string,
      options: { isDropdown?: boolean; shouldAutoSelect?: boolean } = {}
    ) => {
      const { isDropdown = false, shouldAutoSelect = !isDropdown } = options;

      if (query.trim().length < MIN_SEARCH_LENGTH) {
        if (isDropdown) {
          setDropdownResults([]);
        }
        return;
      }

      // Enter 키 직접 검색이 아닌 경우에만 로딩 상태 설정
      if (!isDropdown) {
        setIsLocationSearchLoading(true);
        setHasSearchedLocation(true);
      }

      try {
        const validResults = await getSearchAddress(query);

        if (isDropdown) {
          // 드롭다운용 결과 설정
          setDropdownResults(validResults);
        } else {
          // 확정된 검색 결과를 스토어에 저장
          setLocationResults(validResults);

          // 자동 선택 로직
          if (shouldAutoSelect && !hasUserSelected) {
            if (validResults.length === 1) {
              const selectedResult = validResults[0];
              setSelectedLocation(selectedResult);
              setHasUserSelected(true);
              setIsUserTyping(false);
              setLocationSearchText(selectedResult.name);
            } else if (validResults.length > 1) {
              setSelectedLocation(validResults[0]);
            }
          }
        }
      } finally {
        if (!isDropdown) {
          setIsLocationSearchLoading(false);
        }
      }
    },
    [
      setHasSearchedLocation,
      setLocationResults,
      setSelectedLocation,
      setLocationSearchText,
      hasUserSelected,
      setHasUserSelected,
    ]
  );

  /**
   * 드롭다운 닫기
   */
  const closeDropdown = useCallback(() => {
    setDropdownResults([]);
  }, []);

  /**
   * 디바운스 취소
   */
  const cancelPendingSearch = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = undefined;
    }
  }, []);

  /**
   * 사용자가 주소를 선택했을 때 처리
   */
  const handleSelectLocation = useCallback(
    (result: LocationResult) => {
      setSelectedLocation(result);
      setHasUserSelected(true);
      setIsUserTyping(false);
      setLocationSearchText(result.name);
      setDropdownResults([]); // 드롭다운 닫기

      // 폼 데이터에 주소 정보 업데이트
      // 이 부분은 useEstimateForm의 handleChange를 통해 처리해야 함
      // 현재는 selectedLocation만 설정하면 AddressFields에서 자동으로 표시됨
    },
    [setSelectedLocation, setLocationSearchText, setHasUserSelected]
  );

  /**
   * 입력 필드 변경 처리
   */
  const handleInputChange = useCallback(
    (value: string) => {
      setIsUserTyping(true);
      setLocationSearchText(value);

      // 검색어가 비어있으면 결과 초기화
      if (!value.trim()) {
        setDropdownResults([]);
        setLocationResults([]);
      }
    },
    [setLocationSearchText, setLocationResults]
  );

  /**
   * 입력 변경 시 디바운스 처리
   */
  const handleInputChangeWithDebounce = useCallback(
    (value: string) => {
      handleInputChange(value);

      if (value.trim().length >= MIN_SEARCH_LENGTH) {
        // 이전 타이머 취소
        cancelPendingSearch();

        // 새로운 타이머 설정
        debounceTimerRef.current = setTimeout(() => {
          void searchAddress(value, { isDropdown: true });
        }, 300);
      }
    },
    [handleInputChange, searchAddress, cancelPendingSearch]
  );

  // 클린업: 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    // 상태
    results: dropdownResults, // 호환성을 위해 results로 반환
    locationSearchText,
    isLocationSearchLoading,
    isUserTyping,

    // 핸들러
    handleSearch: searchAddress, // 기존 호환성 유지
    handleSelectLocation,
    handleInputChange,
    handleInputChangeWithDebounce,
    setIsUserTyping,
    closeDropdown,
    cancelPendingSearch,
  };
}
