import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ComparisonSection } from "@src/widgets";

const LEASE = {
  calculations: {
    total_kepco_20years: 1e8,
    total_lease_20years: 8e7,
    savings_20years: 2e7,
    savings_rate_lease_percent: 20,
  },
  total_savings: "2천만원",
  lease_rate: "100",
  kepco_rate: "120",
  yearly_breakdown: [
    { year: 1, kepco_cost: 5e6, lease_cost: 4e6 },
    { year: 5, kepco_cost: 5.5e6, lease_cost: 4e6 },
    { year: 10, kepco_cost: 6e6, lease_cost: 4e6 },
    { year: 15, kepco_cost: 6.5e6, lease_cost: 4e6 },
    { year: 20, kepco_cost: 7e6, lease_cost: 4e6 },
  ],
  chart_data: {
    lease: [{ id: "l1", name: "리스", lease: 4e6, KEPCO: 0 }],
    kepco: [{ id: "k1", name: "한전", lease: 0, KEPCO: 5e6 }],
  },
};

describe("ComparisonSection", () => {
  it("연간 리스 요금·연간 한전 요금 제목과 안내 문구를 렌더한다", () => {
    render(<ComparisonSection leaseData={LEASE} isLoading={false} />);
    expect(screen.getByText("연간 리스 요금")).toBeInTheDocument();
    expect(screen.getByText("연간 한전 요금")).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /발전 효율 감소 및 전기 요금 상승률을 반영한 결과입니다/
      ).length
    ).toBeGreaterThanOrEqual(1);
  });

  it("leaseData가 null이어도 섹션 구조를 렌더한다", () => {
    render(<ComparisonSection leaseData={null} isLoading={false} />);
    expect(screen.getByText("연간 리스 요금")).toBeInTheDocument();
  });

  it("yearly_breakdown에 1,5,10,15,20년이 없으면 빈 차트 데이터로 렌더한다", () => {
    const leaseNoSelectedYears = {
      ...LEASE,
      yearly_breakdown: [{ year: 2, kepco_cost: 1e6, lease_cost: 5e5 }],
    };
    render(
      <ComparisonSection leaseData={leaseNoSelectedYears} isLoading={false} />
    );
    expect(screen.getByText("연간 리스 요금")).toBeInTheDocument();
    expect(screen.getByText("연간 한전 요금")).toBeInTheDocument();
  });
});
