import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SavingsSection } from "@src/widgets";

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
  yearly_breakdown: [],
  chart_data: { lease: [], kepco: [] },
};

describe("SavingsSection", () => {
  it("isLoading이 true면 계산 중...을 보여준다", () => {
    render(<SavingsSection leaseData={null} isLoading={true} />);
    expect(screen.getByText(/지금 리스하면/)).toBeInTheDocument();
    expect(screen.getByText(/계산 중\.\.\. 절감 예상/)).toBeInTheDocument();
  });

  it("leaseData가 없고 isLoading이 false면 데이터 로딩 중...을 보여준다", () => {
    render(<SavingsSection leaseData={null} isLoading={false} />);
    expect(screen.getByText("데이터 로딩 중...")).toBeInTheDocument();
  });

  it("leaseData가 있으면 절감액과 차트를 렌더한다", () => {
    render(<SavingsSection leaseData={LEASE} isLoading={false} />);
    expect(screen.getByText(/20,000,000원 절감 예상/)).toBeInTheDocument();
    expect(screen.queryByText("데이터 로딩 중...")).not.toBeInTheDocument();
  });

  it("안내 문구를 렌더한다", () => {
    render(<SavingsSection leaseData={LEASE} isLoading={false} />);
    expect(
      screen.getByText(
        /계산된 금액은 예시이며, 실제 분석 시 결과가 달라질 수 있습니다/
      )
    ).toBeInTheDocument();
  });

  it("leaseData.calculations.savings_20years가 없으면 '계산 중... 절감 예상'을 보여준다", () => {
    const leaseWithoutSavings = {
      calculations: {
        total_kepco_20years: 1e8,
        total_lease_20years: 8e7,
        savings_rate_lease_percent: 20,
      },
      total_savings: "0원",
      lease_rate: "100",
      kepco_rate: "120",
      yearly_breakdown: [],
      chart_data: { lease: [], kepco: [] },
    };
    render(
      <SavingsSection
        leaseData={leaseWithoutSavings as typeof LEASE}
        isLoading={false}
      />
    );
    expect(screen.getByText(/계산 중\.\.\. 절감 예상/)).toBeInTheDocument();
  });

  it("leaseData에 calculations가 없어도 크래시 없이 로딩 문구를 보여준다", () => {
    const leaseWithoutCalculations = {
      total_savings: "0원",
      lease_rate: "100",
      kepco_rate: "120",
      yearly_breakdown: [],
      chart_data: { lease: [], kepco: [] },
    };

    render(
      <SavingsSection
        leaseData={leaseWithoutCalculations as unknown as typeof LEASE}
        isLoading={false}
      />
    );

    expect(screen.getByText(/계산 중\.\.\. 절감 예상/)).toBeInTheDocument();
    expect(screen.getByText("데이터 로딩 중...")).toBeInTheDocument();
  });
});
