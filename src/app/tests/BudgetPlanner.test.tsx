import {render, screen, fireEvent, cleanup} from "@testing-library/react";
import "@testing-library/jest-dom";
import BudgetPlanner from "@/app/components/calculators/BudgetPlanner";
import {describe, test} from "@jest/globals";

type DoughnutProps = { options: { maintainAspectRatio?: boolean, aspectRatio?: number } };
let lastDoughnutProps: DoughnutProps | null = null;

// Mock Chart.js to prevent rendering errors, and capture the props BudgetPlanner
// passes to <Doughnut/> so we can inspect its aspect ratio per breakpoint.
jest.mock("react-chartjs-2", () => ({
    Doughnut: (props: DoughnutProps) => {
        lastDoughnutProps = props;
        return <div data-testid="mock-chart" />;
    },
}));

function mockMatchMedia(matches: boolean) {
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        onchange: null,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
    }));
}

// Mock window.history.replaceState to prevent test errors
beforeAll(() => {
    global.window.history.replaceState = jest.fn();
});

beforeEach(() => {
    lastDoughnutProps = null;
    mockMatchMedia(false);
});

describe("BudgetPlanner Component", () => {
    test("renders without crashing", () => {
        render(<BudgetPlanner />);
        expect(screen.getByText("Budget Planner")).toBeInTheDocument();
        cleanup()
    });

    test("renders all category tabs", () => {
        render(<BudgetPlanner />);
        const tabs = ["Income", "Bills", "Living", "Finance", "Family", "Travel", "Leisure", "Summary"];
        tabs.forEach(tab => {
            expect(screen.getByRole('button', {name: tab})).toBeInTheDocument();
        });
        cleanup()
    });

    test("updates total income when salary is entered", () => {
        render(<BudgetPlanner />);
        const salaryInput = screen.getByLabelText("salary");
        fireEvent.change(salaryInput, { target: { value: "3000" } });
        const element = screen.getByLabelText("income");
        expect(element).toBeInTheDocument();
        expect(element).toContainHTML("<td class=\"text-md\" aria-label=\"income\"><b>£3000.00</b></td>")
        cleanup()
    });

    test("calculates total expenses correctly", () => {
        render(<BudgetPlanner />);
        fireEvent.click(screen.getByText("Bills"));
        const rentInput = screen.getByLabelText('rent');
        fireEvent.change(rentInput, { target: { value: "1000" } });

        fireEvent.click(screen.getByText("Summary"));
        const element = screen.getByLabelText('expenses');
        expect(element).toBeInTheDocument();
        expect(element).toContainHTML("<td class=\"text-md\" aria-label=\"expenses\"><b>£1000.00</b></td>")
        cleanup()
    });

    test("stacks the summary list above the chart on mobile and keeps them side-by-side from md up", () => {
        render(<BudgetPlanner />);
        fireEvent.click(screen.getByText("Summary"));

        const list = screen.getByTestId("budget-summary-list");
        const chart = screen.getByTestId("budget-summary-chart");

        // Mobile: both panels take the full width, so the list (which comes first
        // in the markup) stacks above the chart instead of squashing it.
        expect(list.className).toContain("w-full");
        expect(chart.className).toContain("w-full");

        // Desktop (md and up): the original side-by-side proportions are preserved.
        expect(list.className).toContain("md:w-3/12");
        expect(chart.className).toContain("md:w-8/12");

        const row = list.parentElement;
        expect(row?.className).toContain("flex-col");
        expect(row?.className).toContain("md:flex-row");
        cleanup()
    });

    test("gives the doughnut a taller aspect ratio on mobile so the ring can use the full panel width", () => {
        mockMatchMedia(true); // matches "(max-width: 767px)"
        render(<BudgetPlanner />);
        fireEvent.click(screen.getByText("Summary"));

        expect(lastDoughnutProps?.options.maintainAspectRatio).toBe(true);
        expect(lastDoughnutProps?.options.aspectRatio).toBeLessThan(1);
        cleanup()
    });

    test("keeps the doughnut's original 1:1 aspect ratio from md up", () => {
        mockMatchMedia(false); // does not match "(max-width: 767px)"
        render(<BudgetPlanner />);
        fireEvent.click(screen.getByText("Summary"));

        expect(lastDoughnutProps?.options.maintainAspectRatio).toBe(true);
        expect(lastDoughnutProps?.options.aspectRatio).toBe(1);
        cleanup()
    });
});
