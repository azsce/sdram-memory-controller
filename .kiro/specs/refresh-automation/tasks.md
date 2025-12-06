# Implementation Plan

- [x] 1. Define refresh type definitions and constants
  - Create `RefreshTriggerMethod` type: "RAS_ONLY" | "CBR" | "HIDDEN"
  - Create `RefreshScheduleMethod` type: "BURST" | "DISTRIBUTED"
  - Create `RefreshConfig` interface with timing parameters (all in ticks)
  - Create `RefreshState` interface with counters and status
  - Define `DEFAULT_REFRESH_CONFIG` with tick-based defaults (retentionTime: 6400, tRFC: 6, distributedInterval: 100)
  - Add types to `src/lib/types.ts`
  - _Requirements: 1.1, 1.9, 3.5, 3.6, 20.1-20.4_

- [x] 2. Implement refresh configuration store
  - [x] 2.1 Create refresh configuration state in simulation store
    - Add `refreshConfig: RefreshConfig` to simulation state
    - Add `refreshState: RefreshState` to simulation state
    - Initialize with default values
    - _Requirements: 20.1-20.6, 26.1-26.5_

  - [x] 2.2 Implement refresh configuration actions
    - Create `setRefreshConfig` action (only when tick === 0)
    - Create validation function `validateRefreshConfig`
    - Ensure configuration persists across simulation reset
    - _Requirements: 3.1-3.3, 3.10-3.13, 19.1-19.14_

  - [x] 2.3 Implement refresh timing calculations
    - Create `calculateSlackTime` function
    - Create `calculateRefreshOverhead` function
    - Create `calculateMaxBurstReadsInSlack` function
    - Create `calculateSafetyMargin` function
    - _Requirements: 19.5-19.10_

- [x] 3. Implement core refresh logic (Memory Controller managed)
  - [x] 3.1 Implement refresh timer and scheduling
    - Create `_checkRefreshDue` internal function
    - Implement `nextRefreshTick` calculation
    - Handle distributed vs burst scheduling
    - _Requirements: 9.1-9.7_

  - [x] 3.2 Implement refresh execution logic
    - Create `_executeRefresh` internal function
    - Implement bank/row counter increment with wrap (& 0xF for row, & 0x3 for bank)
    - Update memory matrix to mark cells as charged
    - _Requirements: 13.1-13.10_

  - [x] 3.3 Implement refresh priority and CPU blocking
    - Create `_predictRefreshConflict` function
    - Create `_blockCPUForRefresh` function
    - Create `_resumeCPUAfterRefresh` function
    - Implement preemptive blocking for long operations
    - _Requirements: 8.1-8.14_

  - [x] 3.4 Implement burst refresh mode
    - Execute all 64 rows (4 banks × 16 rows) consecutively
    - Track progress with `burstRowsCompleted` and `burstTotalRows`
    - Block all operations during burst
    - _Requirements: 5.1-5.4, 6.1-6.7_

  - [x] 3.5 Implement distributed refresh mode
    - Execute one row per interval
    - Calculate interval as retention_time / total_rows
    - Allow operations between refreshes
    - _Requirements: 5.1-5.4, 7.1-7.12_

- [x] 4. Implement refresh trigger signaling patterns
  - [x] 4.1 Implement CBR (CAS-before-RAS) signaling
    - Set CAS LOW first, then RAS LOW
    - Use internal counter (no address bus)
    - Automatic timing-based trigger
    - _Requirements: 11.1-11.12_

  - [x] 4.2 Implement RAS-Only signaling pattern
    - Controller supplies bank/row address on address bus
    - Set RAS LOW, keep CAS HIGH
    - Controller manages external counter
    - _Requirements: 10.1-10.14_

  - [x] 4.3 Implement Hidden refresh signaling pattern
    - Extend READ cycle to perform refresh
    - Keep CAS LOW (data valid), cycle RAS
    - Maintain per-bank refresh counters
    - Track refresh debt per bank
    - _Requirements: 12.1-12.15_

- [x] 5. Implement CPU register management
  - [x] 5.1 Add CPU registers to state
    - Add `cpuRegisters: [number, number, number, number, number, number, number, number]` to state
    - Initialize all registers to 0
    - _Requirements: 25.1, 25.15, 25.16_

  - [x] 5.2 Implement register clearing on read start
    - Clear `dataOutputRegister` to 0
    - Clear `lastReadData` to null
    - Clear burst read buffers
    - _Requirements: 2.1-2.6_

  - [x] 5.3 Implement register update on read complete
    - Write received data to appropriate register (R0-R7)
    - Update `dataOutputRegister` and `lastReadData`
    - _Requirements: 2.7-2.10, 25.4-25.11_

- [x] 6. Implement burst read operation
  - [x] 6.1 Add burst read action to store
    - Create `initiateBurstRead(address, length)` action
    - Validate burst fits within row boundary
    - Calculate total duration for refresh conflict prediction
    - _Requirements: 16.11-16.17_

  - [x] 6.2 Implement dynamic burst length constraints
    - Calculate max burst length based on selected column
    - Auto-reduce burst length when column changes
    - Disable burst when column is 15
    - _Requirements: 16.2-16.10_

  - [x] 6.3 Implement burst read execution
    - Read contiguous column addresses in same row
    - Update CPU registers sequentially (R0-R7)
    - Handle refresh blocking for entire burst
    - _Requirements: 16.12-16.17, 25.5-25.11_

- [x] 7. Remove manual refresh controls from left panel
  - [x] 7.1 Remove refresh control section
    - Delete `refresh-control-section.tsx`
    - Delete `refresh-control/` folder and all files within
    - _Requirements: 15.1-15.7_

  - [x] 7.2 Remove FSM manual controls
    - Remove FSM state selector from left panel
    - Remove manual FSM transition controls
    - _Requirements: 17.1-17.6_

  - [x] 7.3 Update left panel layout
    - Remove refresh control imports
    - Adjust layout spacing after removal
    - _Requirements: 15.7_

- [x] 8. Create refresh configuration dialog
  - [x] 8.1 Create dialog component structure
    - Create `refresh-config-dialog.tsx` in header-panel folder
    - Implement dialog open/close state
    - Add form for configuration options
    - _Requirements: 3.4-3.11_

  - [x] 8.2 Implement trigger method selection
    - Add button group for RAS-Only, CBR, Hidden
    - Display method description based on selection
    - _Requirements: 4.1-4.10_

  - [x] 8.3 Implement schedule method selection
    - Add button group for Burst, Distributed
    - Show appropriate timing inputs based on selection
    - _Requirements: 5.1-5.6, 6.1, 7.1_

  - [x] 8.4 Implement timing parameter inputs
    - Add inputs for refresh interval, retention time, tRFC (all in ticks)
    - Display calculated values (slack time, overhead, safety margin)
    - Implement validation with error messages
    - _Requirements: 6.2-6.7, 7.2-7.12, 19.1-19.14_

  - [x] 8.5 Implement save/cancel functionality
    - Validate configuration before save
    - Apply configuration to store
    - Handle cancel to discard changes
    - _Requirements: 3.10-3.11_

- [x] 9. Add refresh config button to header panel
  - [x] 9.1 Create refresh config button component
    - Create `refresh-config-button.tsx`
    - Enable only when tick === 0
    - Show tooltip when disabled
    - _Requirements: 3.1-3.3_

  - [x] 9.2 Integrate button into toolbar
    - Add button to `toolbar-actions.tsx`
    - Connect to dialog open state
    - _Requirements: 3.1-3.3, 3.12-3.13_

- [x] 10. Update CPU block component
  - [x] 10.1 Remove refresh-related code from CPU block
    - Remove all refresh imports
    - Remove refresh state references
    - Remove refresh conditional logic
    - _Requirements: 1.13_

  - [x] 10.2 Add CPU registers display
    - Create `cpu-registers.tsx` component
    - Display 8 registers labeled R0-R7
    - Show hex values (0x00-0xFF) or empty state (0x--)
    - _Requirements: 25.1, 25.15, 25.16_

  - [x] 10.3 Implement register animations
    - Add clearing animation on read start
    - Add highlight animation on data arrival
    - Add fade out for old values
    - _Requirements: 25.12, 25.17, 25.18_

  - [x] 10.4 Add STALLED state indicator
    - Show STALLED when controller blocks CPU
    - No reason displayed (CPU doesn't know why)
    - _Requirements: 1.6, 8.4, 8.13_

- [x] 11. Update controller block component
  - [x] 11.1 Add refresh status display
    - Create `refresh-status.tsx` component
    - Show current refresh state (IDLE, REFRESHING, etc.)
    - Display trigger method and schedule method
    - _Requirements: 18.1-18.7_

  - [x] 11.2 Add refresh counter display
    - Show current bank (0-3) and row (0-15) being refreshed
    - Show next refresh countdown
    - _Requirements: 13.9, 14.5-14.6_

  - [x] 11.3 Add blocking indicator
    - Show "REFRESH PRIORITY - OPERATIONS BLOCKED" when blocking
    - _Requirements: 8.8_

- [x] 12. Update memory block component
  - [x] 12.1 Update refreshing badge
    - Show bank and row info in badge
    - Display "Refreshing Bank X, Row Y"
    - _Requirements: 14.1-14.4, 22.1_

  - [x] 12.2 Add refresh row highlighting
    - Highlight current refresh row in displayed bank
    - Show indicator when refreshing different bank
    - _Requirements: 14.1-14.3, 22.3_

  - [x] 12.3 Add burst refresh progress
    - Show progress bar for burst refresh
    - Display "Z/64" progress
    - _Requirements: 14.4, 22.2_

- [x] 13. Add burst read UI to left panel
  - [x] 13.1 Create burst read section component
    - Create `burst-read-section.tsx`
    - Add burst length selector with dynamic max
    - Add "Burst Read" button
    - _Requirements: 16.1-16.10_

  - [x] 13.2 Integrate into operations section
    - Add burst read section to operations
    - Connect to store actions
    - _Requirements: 16.1, 16.11_

- [x] 14. Implement data bus animation for burst reads
  - [x] 14.1 Add data bus flow animation
    - Animate data transfer from Memory to CPU
    - Show multiple packets for burst reads
    - _Requirements: 25.2-25.3, 25.19-25.21_

  - [x] 14.2 Add burst progress indicator
    - Show "Burst: X/Y" during burst read
    - _Requirements: 25.14_

- [x] 15. Implement refresh delay logging
  - [x] 15.1 Add delay tracking to refresh state
    - Track delayed refresh count
    - Track max delay observed
    - Calculate delay percentage
    - _Requirements: 23.1-23.9_

  - [x] 15.2 Add delay logging
    - Log when refresh is delayed by operation
    - Log delay duration and percentage
    - Display in debugger view
    - _Requirements: 23.1-23.9_

- [x] 16. Implement refresh deadline monitoring
  - [x] 16.1 Add deadline check
    - Check if current tick > next refresh tick after refresh
    - Log critical error if deadline missed
    - _Requirements: 24.1-24.5_

- [x] 17. Update bank precharge handling
  - [x] 17.1 Implement precharge before refresh
    - Check if all banks are idle before refresh
    - Issue PRECHARGE_ALL if any bank active
    - Wait for tRP before proceeding
    - _Requirements: 21.1-21.6_

- [x] 18. Clean up deprecated code
  - [x] 18.1 Remove old refresh mode handling
    - Remove `refreshMode` state (replaced by triggerMethod)
    - Remove `totalRowsToRefresh` (automatic calculation)
    - Remove manual trigger actions
    - _Requirements: 15.1-15.7_

  - [x] 18.2 Update state handlers
    - Update `handleHiddenRefreshState` for new architecture
    - Ensure all refresh logic is controller-managed
    - _Requirements: 1.1-1.15_

- [ ] 19. Write unit tests for refresh logic
  - Test refresh configuration validation
  - Test refresh counter increment and wrap
  - Test timing calculations
  - Test CPU register management
  - _Requirements: All_
