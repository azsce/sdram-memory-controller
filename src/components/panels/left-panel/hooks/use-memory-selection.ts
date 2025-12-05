import { useState, useCallback, useMemo } from "react";
import { MEMORY_CONFIG } from "../constants";
import { calculateMaxBurstLength } from "@/src/lib/types";

export function useMemorySelection() {
  const [selectedBank, setSelectedBank] = useState<number>(0);
  const [selectedRow, setSelectedRow] = useState<number>(0);
  const [selectedColumn, setSelectedColumn] = useState<number>(0);
  const [selectedData, setSelectedData] = useState<number>(MEMORY_CONFIG.DEFAULT_DATA_VALUE);
  const [selectedBurstLength, setSelectedBurstLength] = useState<number>(4);

  // Calculate max burst length based on selected column (Requirements 16.2-16.10)
  const maxBurstLength = useMemo(() => calculateMaxBurstLength(selectedColumn), [selectedColumn]);

  // Check if burst is disabled (column 15)
  const isBurstDisabled = maxBurstLength === 0;

  const handleBankChange = useCallback((bank: number) => {
    setSelectedBank(bank);
  }, []);

  const handleRowChange = useCallback((row: number) => {
    setSelectedRow(row);
  }, []);

  // Handle column change with auto-reduce burst length (Requirements 16.9-16.10)
  const handleColumnChange = useCallback((column: number) => {
    setSelectedColumn(column);
    const newMaxBurstLength = calculateMaxBurstLength(column);
    // Auto-reduce burst length if current value exceeds new maximum
    setSelectedBurstLength(prev => Math.min(prev, Math.max(1, newMaxBurstLength)));
  }, []);

  const handleDataChange = useCallback((data: number) => {
    setSelectedData(data);
  }, []);

  // Handle burst length change with validation
  const handleBurstLengthChange = useCallback((length: number) => {
    // Clamp to valid range (1 to maxBurstLength)
    const clampedLength = Math.min(Math.max(1, length), maxBurstLength);
    setSelectedBurstLength(clampedLength);
  }, [maxBurstLength]);

  return {
    selectedBank,
    selectedRow,
    selectedColumn,
    selectedData,
    selectedBurstLength,
    maxBurstLength,
    isBurstDisabled,
    setSelectedBank: handleBankChange,
    setSelectedRow: handleRowChange,
    setSelectedColumn: handleColumnChange,
    setSelectedData: handleDataChange,
    setSelectedBurstLength: handleBurstLengthChange,
  };
}
