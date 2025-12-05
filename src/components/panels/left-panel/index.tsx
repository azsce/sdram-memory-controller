"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { Section } from "./section";
import { CPUStatusSection } from "./cpu-status-section";
import { AddressSelectionSection } from "./address-selection-section";
import { DataSection } from "./data-section";
import { OperationsSection } from "./operations-section";
import { RefreshControlSection } from "./refresh-control-section";
import { FSMControlSection } from "./fsm-control-section";
import { BankStatusSection } from "./bank-status-section";
import { useMemoryOperations } from "./use-memory-operations";

export function LeftPanel() {
  const {
    cpuState,
    fsmState,
    lastReadData,
    currentAddress,
    banks,
    initiateRead,
    initiateWrite,
    initiateBurstRead,
    cancelOperation,
    decomposeAddress,
    forceState,
    errors,
    refreshMode,
    setRefreshMode,
    hiddenRefresh,
    refreshCounter,
    nextRefreshTick,
    tick,
    totalRowsToRefresh,
    setTotalRowsToRefresh,
    initiateHiddenRefresh,
    isRefreshing,
    refreshRowCounter,
  } = useSimulationStore();

  const { transitionMode, setTransitionMode } = useUIStore();

  const {
    selectedBank,
    selectedRow,
    selectedColumn,
    selectedData,
    selectedBurstLength,
    maxBurstLength,
    isBurstDisabled,
    setSelectedBank,
    setSelectedRow,
    setSelectedColumn,
    setSelectedData,
    setSelectedBurstLength,
    handleRead,
    handleWrite,
    handleQuickAddress,
    handleRandomAccess,
    handleBurstRead,
  } = useMemoryOperations({ initiateRead, initiateWrite, initiateBurstRead, decomposeAddress });

  return (
    <div className="h-full overflow-y-auto p-2 space-y-2 bg-card">
      <Section title="CPU Status">
        <CPUStatusSection
          cpuState={cpuState}
          currentAddress={currentAddress}
          lastReadData={lastReadData}
          errors={errors}
        />
      </Section>

      <Section title="Address">
        <AddressSelectionSection
          selectedBank={selectedBank}
          selectedRow={selectedRow}
          selectedColumn={selectedColumn}
          banks={banks}
          onBankChange={setSelectedBank}
          onRowChange={setSelectedRow}
          onColumnChange={setSelectedColumn}
          onQuickAddress={handleQuickAddress}
        />
      </Section>

      <Section title="Data (Write)">
        <DataSection selectedData={selectedData} onDataChange={setSelectedData} />
      </Section>

      <Section title="Operations">
        <OperationsSection
          cpuState={cpuState}
          onRead={handleRead}
          onWrite={handleWrite}
          onRandomAccess={handleRandomAccess}
          onBurstRead={handleBurstRead}
          onCancel={cancelOperation}
          burstLength={selectedBurstLength}
          maxBurstLength={maxBurstLength}
          isBurstDisabled={isBurstDisabled}
          onBurstLengthChange={setSelectedBurstLength}
        />
      </Section>

      <Section title="Refresh Control">
        <RefreshControlSection
          refreshMode={refreshMode}
          fsmState={fsmState}
          isRefreshing={isRefreshing}
          totalRowsToRefresh={totalRowsToRefresh}
          tick={tick}
          nextRefreshTick={nextRefreshTick}
          refreshCounter={refreshCounter}
          hiddenRefresh={hiddenRefresh}
          refreshRowCounter={refreshRowCounter}
          onRefreshModeChange={setRefreshMode}
          onTotalRowsChange={setTotalRowsToRefresh}
          onInitiateHiddenRefresh={initiateHiddenRefresh}
        />
      </Section>

      <Section title="FSM Control">
        <FSMControlSection
          transitionMode={transitionMode}
          fsmState={fsmState}
          onTransitionModeChange={setTransitionMode}
          onForceState={forceState}
        />
      </Section>

      <Section title="Banks">
        <BankStatusSection banks={banks} />
      </Section>
    </div>
  );
}
