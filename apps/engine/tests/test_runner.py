from runner import (
    handle_layout_estimate,
    handle_lease_comparison,
    handle_rps_estimate,
    handle_solar_calculate_generation,
    handle_solar_estimate,
)


def test_handle_solar_calculate_generation_returns_expected_shape() -> None:
    result = handle_solar_calculate_generation({"capacity": 10})

    assert result["annualGeneration"] > 0
    assert result["eflh"] > 0
    assert len(result["monthlyGeneration"]) == 12
    assert result["monthlyGeneration"][0]["month"] == 1


def test_handle_solar_estimate_returns_capacity_and_costs() -> None:
    result = handle_solar_estimate({"roof_area": 150})

    assert result["recommended_capacity"] > 0
    assert result["estimated_monthly_generation"] > 0
    assert result["installation_cost"] > 0


def test_handle_layout_estimate_returns_orientation_metadata() -> None:
    result = handle_layout_estimate(
        {
            "roof_dimensions": {"width": 20, "length": 10},
            "panel_orientation": "southwest",
        }
    )

    assert result["capacity_kw"] > 0
    assert result["orientation"] == "남서향"
    assert result["azimuth_deg"] == 225.0


def test_handle_rps_estimate_returns_financial_metrics() -> None:
    result = handle_rps_estimate({"capacity": 100, "contract_period": 15})

    assert result["annual_revenue"] > 0
    assert result["irr"] > 0
    assert result["total_investment"] > 0


def test_handle_lease_comparison_returns_best_option() -> None:
    result = handle_lease_comparison(
        {
            "generation_capacity_kw": 100,
            "annual_generation_kwh": 127_750,
            "panel_count": 140,
        }
    )

    assert "best_option" in result["comparison"]
    assert len(result["yearly_breakdown"]) == 20
