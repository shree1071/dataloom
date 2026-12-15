import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoundNumericForm from "../RoundNumericForm";

vi.mock("../../../api", () => ({
  transformProject: vi.fn(),
}));

vi.mock("../../../hooks/usePreviewSave", () => ({
  default: () => ({ saving: false, handleSave: vi.fn() }),
}));

vi.mock("../../../context/ProjectContext", () => ({
  useProjectContext: () => ({
    columns: ["price", "label"],
    dtypes: { price: "float64", label: "object" },
    pageSize: 50,
    isPreviewMode: false,
    enterPreviewMode: vi.fn(),
    cancelPreview: vi.fn(),
  }),
}));

vi.mock("../../common/ColumnSelect", () => ({
  default: ({
    value,
    onChange,
    options,
    placeholder,
  }: {
    value: string;
    onChange: (value: string) => void;
    options?: string[];
    placeholder?: string;
  }) => (
    <select aria-label="Column" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {(options ?? []).map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("../../common/Select", () => ({
  default: ({
    value,
    onChange,
    options,
  }: {
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <select aria-label="Mode" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("RoundNumericForm", () => {
  it("validates decimals range and captures roundNumeric payload", () => {
    const onCapture = vi.fn();
    render(<RoundNumericForm projectId="proj-1" onClose={vi.fn()} onCapture={onCapture} />);

    fireEvent.change(screen.getByLabelText("Column"), { target: { value: "price" } });
    fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "ceil" } });
    fireEvent.change(screen.getByLabelText(/Decimal Places/i), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(screen.getByText(/between -6 and 12/i)).toBeInTheDocument();
    expect(onCapture).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Decimal Places/i), { target: { value: "2" } });
    fireEvent.change(screen.getByPlaceholderText(/Leave blank to overwrite in-place/i), {
      target: { value: "price_rounded" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(onCapture).toHaveBeenCalledWith({
      action_type: "roundNumeric",
      action_details: {
        operation_type: "roundNumeric",
        round_numeric_params: {
          column: "price",
          mode: "ceil",
          decimals: 2,
          output_column: "price_rounded",
        },
      },
    });
  });
});
