import {render, screen, fireEvent, cleanup} from "@testing-library/react";
import "@testing-library/jest-dom";
import {describe, test, expect, beforeEach, afterEach} from "@jest/globals";
import QualityMetricsDashboard, {
  formatCompactAxisValue,
  formatPercentAxisValue,
} from "@/app/components/calculators/QualityMetricsDashboard";

type LineCallProps = {
  data: { datasets: { label: string }[] },
  options: { scales: { y: { ticks: { callback: (val: number) => string } } } },
};

const lineCalls: LineCallProps[] = [];

// Mock Chart.js to prevent rendering errors, and capture the props each
// Sparkline passes to <Line/> so we can inspect its axis formatter.
jest.mock("react-chartjs-2", () => ({
  Line: (props: LineCallProps) => {
    lineCalls.push(props);
    return <div data-testid="mock-line-chart" />;
  },
}));

describe("formatCompactAxisValue / formatPercentAxisValue", () => {
  test("formats percent-based axis values with a % suffix", () => {
    expect(formatPercentAxisValue(0.205)).toBe("21%");
  });

  test("formats money-based axis values without a % suffix", () => {
    expect(formatCompactAxisValue(60000)).not.toContain("%");
    expect(formatCompactAxisValue(60000)).toBe("60.0K");
  });

  test("abbreviates millions and billions, keeps the sign and leaves small values whole", () => {
    expect(formatCompactAxisValue(72800000000)).toBe("72.8B");
    expect(formatCompactAxisValue(1500000)).toBe("1.5M");
    expect(formatCompactAxisValue(-1500000000)).toBe("-1.5B");
    expect(formatCompactAxisValue(999)).toBe("999");
    expect(formatCompactAxisValue(0)).toBe("0");
  });
});

describe("QualityMetricsDashboard FCF axis", () => {
  beforeEach(() => {
    lineCalls.length = 0;
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  test("Free Cash Flow axis has no % while ROCE/Gross Margin/Operating Margin keep %", () => {
    render(<QualityMetricsDashboard />);
    fireEvent.click(screen.getByText("GOOGL"));

    const byLabel = (label: string) =>
      lineCalls.find((call) => call.data.datasets[0].label === label);

    const fcfCall = byLabel("FCF");
    const roceCall = byLabel("ROCE");
    const grossMarginCall = byLabel("Gross Margin");
    const operatingMarginCall = byLabel("Operating Margin");

    expect(fcfCall).toBeDefined();
    expect(roceCall).toBeDefined();
    expect(grossMarginCall).toBeDefined();
    expect(operatingMarginCall).toBeDefined();

    const fcfTick = fcfCall!.options.scales.y.ticks.callback(60000);
    expect(fcfTick).not.toContain("%");

    expect(roceCall!.options.scales.y.ticks.callback(0.2)).toContain("%");
    expect(grossMarginCall!.options.scales.y.ticks.callback(0.5)).toContain("%");
    expect(operatingMarginCall!.options.scales.y.ticks.callback(0.2)).toContain("%");
  });
});
