import { captureStep, type TransformFormProps } from "./transformFormProps";
import { useState, useEffect, useMemo, useRef, FormEvent } from "react";
import { transformProject } from "../../api";
import { ROUND_NUMERIC } from "../../constants/operationTypes";
import { useProjectContext } from "../../context/ProjectContext";
import usePreviewSave from "../../hooks/usePreviewSave";
import useError from "../../hooks/useError";
import FormErrorAlert from "../common/FormErrorAlert";
import ColumnSelect from "../common/ColumnSelect";
import Select from "../common/Select";
import Button from "../common/Button";
import { isNumeric } from "../visualizations/chartFields";

const MODE_OPTIONS = [
  { value: "round", label: "Round (Nearest)" },
  { value: "floor", label: "Floor (Round Down)" },
  { value: "ceil", label: "Ceiling (Round Up)" },
  { value: "trunc", label: "Truncate (Toward Zero)" },
];

const RoundNumericForm = ({ projectId, onClose, onCapture }: TransformFormProps) => {
  const { columns, dtypes, pageSize, isPreviewMode, enterPreviewMode, cancelPreview } =
    useProjectContext();

  const [column, setColumn] = useState("");
  const [mode, setMode] = useState("round");
  const [decimals, setDecimals] = useState("0");
  const [outputColumn, setOutputColumn] = useState("");
  const [loading, setLoading] = useState(false);
  const { error, setError, clearError, handleError } = useError();
  const { saving, handleSave } = usePreviewSave({ clearError, handleError, onClose });

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const numericColumns = useMemo(() => {
    const filtered = columns.filter((col) => isNumeric(dtypes[col] ?? ""));
    return filtered.length > 0 ? filtered : columns;
  }, [columns, dtypes]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearError();

    if (!column) {
      setError("Please select a numeric column.");
      return;
    }

    const parsedDecimals = Number(decimals);
    if (!Number.isInteger(parsedDecimals) || parsedDecimals < -6 || parsedDecimals > 12) {
      setError("Decimals must be a whole number between -6 and 12.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        operation_type: ROUND_NUMERIC,
        round_numeric_params: {
          column,
          mode,
          decimals: parsedDecimals,
          output_column: outputColumn.trim() || null,
        },
      };
      if (captureStep(onCapture, payload)) return;

      const response = await transformProject(projectId, payload, {
        preview: true,
        page: 1,
        pageSize,
      });
      if (!mounted.current) return;
      enterPreviewMode(
        response.columns,
        response.rows,
        response.dtypes,
        { projectId, payload },
        {
          total_rows: response.total_rows,
          total_pages: response.total_pages,
          page: response.page,
          page_size: response.page_size,
        },
      );
    } catch (err) {
      if (mounted.current) handleError(err);
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const handleCancel = () => {
    if (isPreviewMode) {
      cancelPreview();
    } else {
      onClose();
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="block text-sm font-medium text-foreground">Column:</label>
          <ColumnSelect
            value={column}
            onChange={setColumn}
            options={numericColumns}
            placeholder="Select numeric column..."
            required
          />
        </div>

        <div className="mb-3">
          <label className="block text-sm font-medium text-foreground">Mode:</label>
          <Select value={mode} onChange={setMode} options={MODE_OPTIONS} />
        </div>

        <div className="mb-3">
          <label className="block text-sm font-medium text-foreground" htmlFor="round-decimals">
            Decimal Places (-6 to 12):
          </label>
          <input
            id="round-decimals"
            type="number"
            min={-6}
            max={12}
            step={1}
            value={decimals}
            onChange={(e) => setDecimals(e.target.value)}
            className="w-full rounded border border-app-border bg-surface px-2 py-1.5 text-sm text-foreground"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-foreground">
            Output Column (optional):
          </label>
          <input
            type="text"
            value={outputColumn}
            onChange={(e) => setOutputColumn(e.target.value)}
            placeholder="Leave blank to overwrite in-place"
            className="w-full rounded border border-app-border bg-surface px-2 py-1.5 text-sm text-foreground"
          />
        </div>

        <div className="flex justify-between">
          <div className="flex gap-2">
            <Button type="submit" disabled={loading || saving || isPreviewMode}>
              {loading ? "Applying..." : "Apply"}
            </Button>
            {isPreviewMode && (
              <Button type="button" onClick={handleSave} disabled={saving} variant="success">
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            )}
          </div>
          <Button
            type="button"
            onClick={handleCancel}
            disabled={loading || saving}
            variant="secondary"
          >
            {isPreviewMode ? "Cancel Preview" : "Cancel"}
          </Button>
        </div>
      </form>
      <FormErrorAlert message={error} />
    </div>
  );
};

export default RoundNumericForm;
