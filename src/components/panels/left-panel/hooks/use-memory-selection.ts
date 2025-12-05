import { useState, useCallback } from "react";
import { MEMORY_CONFIG } from "../constants";

export function useMemorySelection() {
  const [selectedBank, setSelectedBank] = useState<number>(0);
  const [selectedRow, setSelectedRow] = useState<number>(0);
  const [selectedColumn, setSelectedColumn] = useState<number>(0);
  const [selectedData, setSelectedData] = useState<number>(MEMORY_CONFIG.DEFAULT_DATA_VALUE);

  const handleBankChange = useCallback((bank: number) => {
    setSelectedBank(bank);
  }, []);

  const handleRowChange = useCallback((row: number) => {
    setSelectedRow(row);
  }, []);

  const handleColumnChange = useCallback((column: number) => {
    setSelectedColumn(column);
  }, []);

  const handleDataChange = useCallback((data: number) => {
    setSelectedData(data);
  }, []);

  return {
    selectedBank,
    selectedRow,
    selectedColumn,
    selectedData,
    setSelectedBank: handleBankChange,
    setSelectedRow: handleRowChange,
    setSelectedColumn: handleColumnChange,
    setSelectedData: handleDataChange,
  };
}
