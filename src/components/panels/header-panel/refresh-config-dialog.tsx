"use client";

import { useState, useCallback, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { ButtonGroup } from "@/src/components/ui/button-group";
import { AlertCircle, Info } from "lucide-react";
import type { RefreshConfig, RefreshTriggerMethod, RefreshScheduleMethod } from "@/src/lib/types";
import { DEFAULT_REFRESH_CONFIG } from "@/src/lib/types";
import {
  validateRefreshConfig,
  calculateRefreshTimings,
  type RefreshTimingCalculations,
} from "@/src/store/simulation-store/refresh-config";

interface RefreshConfigDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly currentConfig: RefreshConfig;
  readonly onSave: (config: RefreshConfig) => { success: boolean; errors: string[]; warnings: string[] };
}

/** Trigger method descriptions for user education */
const TRIGGER_METHOD_DESCRIPTIONS: Record<RefreshTriggerMethod, string> = {
  RAS_ONLY: "External trigger - Controller supplies row address on address bus",
  CBR: "Automatic - Chip uses internal counter (CAS-before-RAS)",
  HIDDEN: "Opportunistic - Requires active READ operations to piggyback refresh",
};

/** Schedule method descriptions for user education */
const SCHEDULE_METHOD_DESCRIPTIONS: Record<RefreshScheduleMethod, string> = {
  BURST: "All 64 rows refreshed consecutively in one long pause",
  DISTRIBUTED: "Individual rows refreshed at evenly-spaced intervals",
};

/** Trigger method labels */
const TRIGGER_METHOD_LABELS: Record<RefreshTriggerMethod, string> = {
  RAS_ONLY: "RAS-Only",
  CBR: "CBR",
  HIDDEN: "Hidden",
};

/** Schedule method labels */
const SCHEDULE_METHOD_LABELS: Record<RefreshScheduleMethod, string> = {
  BURST: "Burst",
  DISTRIBUTED: "Distributed",
};


/**
 * Formats a number for display with appropriate precision.
 */
function formatNumber(value: number, decimals: number = 1): string {
  return value.toFixed(decimals);
}

/**
 * Generic method selection component for button groups with descriptions.
 * Reduces duplication between TriggerMethodSelection and ScheduleMethodSelection.
 */
interface MethodSelectionProps<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: readonly T[];
  readonly labels: Record<T, string>;
  readonly descriptions: Record<T, string>;
  readonly onChange: (method: T) => void;
}

function MethodSelection<T extends string>({
  label,
  value,
  options,
  labels,
  descriptions,
  onChange,
}: MethodSelectionProps<T>) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <ButtonGroup className="w-full">
        {options.map(option => (
          <Button
            key={option}
            type="button"
            variant={value === option ? "default" : "outline"}
            className="flex-1"
            onClick={() => { onChange(option); }}
          >
            {labels[option]}
          </Button>
        ))}
      </ButtonGroup>
      <p className="text-xs text-muted-foreground flex items-center gap-1">
        <Info className="h-3 w-3" />
        {descriptions[value]}
      </p>
    </div>
  );
}

/**
 * Generic numeric input component for timing parameters.
 * Reduces duplication between timing input fields.
 */
interface NumericInputProps {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
}

function NumericInput({ id, label, value, onChange }: NumericInputProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input
        id={id}
        type="number"
        min={1}
        value={value}
        onChange={e => { onChange(parseInt(e.target.value, 10) || 0); }}
        className="h-8"
      />
    </div>
  );
}


interface TimingParameterInputsProps {
  readonly config: RefreshConfig;
  readonly onChange: (updates: Partial<RefreshConfig>) => void;
  readonly errors: readonly string[];
}

/**
 * Timing Parameter Inputs Component
 * Requirements: 6.2-6.7, 7.2-7.12, 19.1-19.14
 */
function TimingParameterInputs({ config, onChange, errors }: TimingParameterInputsProps) {
  const isBurst = config.scheduleMethod === "BURST";
  const intervalId = isBurst ? "burstPeriod" : "distributedInterval";
  const intervalLabel = isBurst ? "Burst Period" : "Refresh Interval";
  const intervalValue = isBurst ? config.burstPeriod : config.distributedInterval;
  const intervalKey = isBurst ? "burstPeriod" : "distributedInterval";

  return (
    <div className="space-y-4">
      <Label className="text-sm font-medium">Timing Parameters (all in virtual clock ticks)</Label>
      
      <div className="grid grid-cols-2 gap-4">
        <NumericInput
          id={intervalId}
          label={intervalLabel}
          value={intervalValue}
          onChange={value => { onChange({ [intervalKey]: value }); }}
        />
        <NumericInput
          id="retentionTime"
          label="Retention Time"
          value={config.retentionTime}
          onChange={value => { onChange({ retentionTime: value }); }}
        />
        <NumericInput
          id="tRFC"
          label="tRFC (Refresh Cycle Time)"
          value={config.tRFC}
          onChange={value => { onChange({ tRFC: value }); }}
        />
      </div>

      {errors.length > 0 && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            Validation Errors
          </div>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface CalculatedValuesDisplayProps {
  readonly timings: RefreshTimingCalculations;
  readonly config: RefreshConfig;
}

/**
 * Calculated Values Display Component
 * Requirements: 19.5-19.10
 */
function CalculatedValuesDisplay({ timings, config }: CalculatedValuesDisplayProps) {
  const interval = config.scheduleMethod === "DISTRIBUTED" ? config.distributedInterval : config.burstPeriod;
  const slackPercentage = interval > 0 ? (timings.slackTime / interval) * 100 : 0;
  const delayPercentage = interval > 0 ? (8 / interval) * 100 : 0;

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Calculated Values</Label>
      <div className="rounded-md bg-muted/50 p-3 text-xs space-y-1">
        <div className="flex justify-between">
          <span>Slack time:</span>
          <span className="font-mono">{timings.slackTime} ticks ({formatNumber(slackPercentage)}% of interval)</span>
        </div>
        <div className="flex justify-between">
          <span>Refresh overhead:</span>
          <span className="font-mono">{formatNumber(timings.refreshOverhead)}%</span>
        </div>
        <div className="flex justify-between">
          <span>Max burst reads in slack:</span>
          <span className="font-mono">{timings.maxBurstReadsInSlack}</span>
        </div>
        <div className="flex justify-between">
          <span>Safety margin:</span>
          <span className="font-mono">{timings.safetyMargin} ticks</span>
        </div>
      </div>
      
      <div className="rounded-md bg-blue-500/10 p-3 text-xs text-blue-700 dark:text-blue-300 flex items-start gap-2">
        <Info className="h-4 w-4 mt-0.5 shrink-0" />
        <span>
          Delaying refresh by one operation (~8 ticks) is only {formatNumber(delayPercentage)}% of the interval
        </span>
      </div>
    </div>
  );
}


/**
 * Resets dialog state when opening.
 */
function useDialogOpenReset(
  currentConfig: RefreshConfig,
  setLocalConfig: (config: RefreshConfig) => void,
  setSaveWarnings: (warnings: string[]) => void
) {
  return useCallback(() => {
    setLocalConfig({ ...currentConfig });
    setSaveWarnings([]);
  }, [currentConfig, setLocalConfig, setSaveWarnings]);
}

/** Trigger method options */
const TRIGGER_METHODS: readonly RefreshTriggerMethod[] = ["RAS_ONLY", "CBR", "HIDDEN"];

/** Schedule method options */
const SCHEDULE_METHODS: readonly RefreshScheduleMethod[] = ["BURST", "DISTRIBUTED"];

interface DialogFormContentProps {
  readonly config: RefreshConfig;
  readonly timings: RefreshTimingCalculations;
  readonly validationErrors: readonly string[];
  readonly warnings: readonly string[];
  readonly onConfigChange: (updates: Partial<RefreshConfig>) => void;
}

/**
 * Dialog form content - extracted to reduce main component size.
 */
function DialogFormContent({
  config,
  timings,
  validationErrors,
  warnings,
  onConfigChange,
}: DialogFormContentProps) {
  return (
    <div className="space-y-6 py-4">
      <MethodSelection
        label="Trigger Method"
        value={config.triggerMethod}
        options={TRIGGER_METHODS}
        labels={TRIGGER_METHOD_LABELS}
        descriptions={TRIGGER_METHOD_DESCRIPTIONS}
        onChange={triggerMethod => { onConfigChange({ triggerMethod }); }}
      />

      <MethodSelection
        label="Schedule Method"
        value={config.scheduleMethod}
        options={SCHEDULE_METHODS}
        labels={SCHEDULE_METHOD_LABELS}
        descriptions={SCHEDULE_METHOD_DESCRIPTIONS}
        onChange={scheduleMethod => { onConfigChange({ scheduleMethod }); }}
      />

      <TimingParameterInputs
        config={config}
        onChange={onConfigChange}
        errors={validationErrors}
      />

      <CalculatedValuesDisplay timings={timings} config={config} />

      {warnings.length > 0 && (
        <div className="rounded-md bg-yellow-500/10 p-3 text-sm text-yellow-700 dark:text-yellow-300">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            Warnings
          </div>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface DialogActionsProps {
  readonly isValid: boolean;
  readonly onSave: () => void;
  readonly onCancel: () => void;
  readonly onResetDefaults: () => void;
}

/**
 * Dialog footer actions - extracted to reduce main component size.
 */
function DialogActions({ isValid, onSave, onCancel, onResetDefaults }: DialogActionsProps) {
  return (
    <DialogFooter className="flex-col sm:flex-row gap-2">
      <Button type="button" variant="ghost" onClick={onResetDefaults} className="sm:mr-auto">
        Reset to Defaults
      </Button>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="button" onClick={onSave} disabled={!isValid}>
        Save
      </Button>
    </DialogFooter>
  );
}

/**
 * Custom hook for managing dialog state and handlers.
 */
function useRefreshConfigDialogState(
  currentConfig: RefreshConfig,
  onSave: RefreshConfigDialogProps["onSave"],
  onClose: () => void
) {
  const [localConfig, setLocalConfig] = useState<RefreshConfig>(() => ({ ...currentConfig }));
  const [saveWarnings, setSaveWarnings] = useState<string[]>([]);

  const resetDialogState = useDialogOpenReset(currentConfig, setLocalConfig, setSaveWarnings);
  const handleDialogClose = useCallback(() => { onClose(); }, [onClose]);

  const updateConfig = useCallback((updates: Partial<RefreshConfig>) => {
    setLocalConfig(prev => ({ ...prev, ...updates }));
    setSaveWarnings([]);
  }, []);

  const validation = useMemo(() => validateRefreshConfig(localConfig), [localConfig]);
  const timings = useMemo(() => calculateRefreshTimings(localConfig), [localConfig]);

  const handleSave = useCallback(() => {
    const result = onSave(localConfig);
    if (result.success) {
      if (result.warnings.length > 0) { setSaveWarnings(result.warnings); }
      onClose();
    }
  }, [localConfig, onSave, onClose]);

  const handleCancel = useCallback(() => {
    setLocalConfig({ ...currentConfig });
    setSaveWarnings([]);
    onClose();
  }, [currentConfig, onClose]);

  const handleResetDefaults = useCallback(() => {
    setLocalConfig({ ...DEFAULT_REFRESH_CONFIG });
    setSaveWarnings([]);
  }, []);

  const allWarnings = useMemo(
    () => [...validation.warnings, ...saveWarnings],
    [validation.warnings, saveWarnings]
  );

  return {
    localConfig,
    validation,
    timings,
    allWarnings,
    updateConfig,
    handleSave,
    handleCancel,
    handleResetDefaults,
    resetDialogState,
    handleDialogClose,
  };
}

/**
 * Refresh Configuration Dialog Component
 * 
 * Allows users to configure refresh settings before simulation starts.
 * Configuration can only be changed when tick === 0.
 * 
 * Requirements: 3.4-3.11
 */
export function RefreshConfigDialog({
  isOpen,
  onClose,
  currentConfig,
  onSave,
}: RefreshConfigDialogProps) {
  const {
    localConfig,
    validation,
    timings,
    allWarnings,
    updateConfig,
    handleSave,
    handleCancel,
    handleResetDefaults,
    resetDialogState,
    handleDialogClose,
  } = useRefreshConfigDialogState(currentConfig, onSave, onClose);

  const onDialogOpen = resetDialogState;
  const onDialogClosed = handleDialogClose;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { (open ? onDialogOpen : onDialogClosed)(); }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Refresh Configuration</DialogTitle>
          <DialogDescription>
            Configure SDRAM refresh parameters. Changes can only be made when simulation is reset (tick = 0).
          </DialogDescription>
        </DialogHeader>

        <DialogFormContent
          config={localConfig}
          timings={timings}
          validationErrors={validation.errors}
          warnings={allWarnings}
          onConfigChange={updateConfig}
        />

        <DialogActions
          isValid={validation.isValid}
          onSave={handleSave}
          onCancel={handleCancel}
          onResetDefaults={handleResetDefaults}
        />
      </DialogContent>
    </Dialog>
  );
}
