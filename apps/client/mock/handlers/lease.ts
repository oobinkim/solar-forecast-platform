import { http, HttpResponse } from "msw";

/**
 * Lease comparison API handlers
 */
const leasePriceFixture = {
  calculations: {
    total_kepco_20years: 100000000,
    total_lease_20years: 80000000,
    savings_20years: 20000000,
    savings_rate_lease_percent: 20,
  },
  total_savings: "2천만원",
  lease_rate: "100",
  kepco_rate: "120",
  yearly_breakdown: [
    { year: 1, kepco_cost: 5000000, lease_cost: 4000000 },
    { year: 2, kepco_cost: 5100000, lease_cost: 4000000 },
  ],
  chart_data: {
    lease: [{ id: "l1", name: "리스", lease: 4000000, KEPCO: 0 }],
    kepco: [{ id: "k1", name: "한전", lease: 0, KEPCO: 5000000 }],
  },
};

export const leaseHandlers = [
  http.post("/api/lease-comparison/", () => {
    return HttpResponse.json({
      status: true,
      statusCode: 200,
      message: null,
      data: leasePriceFixture,
    });
  }),
];
