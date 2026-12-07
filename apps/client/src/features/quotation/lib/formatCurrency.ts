/**
 * 원 단위 금액을 한국식 표기로 변환
 *
 * @param rawValue - 원 단위 금액 (1 = 1원)
 * @returns 한국식 금액 표기 (예: "3억 2천 백만원", "5천만원", "1234만원")
 */
export function formatCurrency(rawValue: number): string {
  // 부동소수 오차 제거
  const amountInWon = Math.round(rawValue);

  // 만원 단위로 변환
  const amountInTenThousand = Math.floor(amountInWon / 10_000);

  // 1억 이상
  if (amountInTenThousand >= 10_000) {
    // 억 (1억 = 10,000만원)
    const hundredMillion = Math.floor(amountInTenThousand / 10_000);
    const remainderAfterHundredMillion = amountInTenThousand % 10_000;

    // 천만 (1천만 = 1,000만원)
    const tenMillion = Math.floor(remainderAfterHundredMillion / 1_000);
    const remainderAfterTenMillion = remainderAfterHundredMillion % 1_000;

    // 백만 (1백만 = 100만원)
    const oneMillion = Math.floor(remainderAfterTenMillion / 100);

    const parts: string[] = [];
    if (hundredMillion > 0) {
      parts.push(`${hundredMillion}억`);
    }
    if (tenMillion > 0) {
      parts.push(`${tenMillion}천`);
    }
    if (oneMillion > 0) {
      parts.push(`${oneMillion}백`);
    }

    return `${parts.join(" ")}만원`;
  }

  // 1억 미만 & 정확히 천만원 단위
  if (amountInTenThousand >= 1_000 && amountInTenThousand % 1_000 === 0) {
    return `${amountInTenThousand / 1_000}천만원`;
  }

  return `${amountInTenThousand}만원`;
}
