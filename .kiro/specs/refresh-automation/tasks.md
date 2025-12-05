# Implementation Plan: Refresh Automation

## Overview

This implementation plan breaks down the refresh automation feature into discrete, manageable tasks. Each task builds incrementally, ensuring the system remains functional throughout the refactoring process.

## Task List

- [ ] 1. Update core type definitions for refresh automation
  - Update `RefreshMethod` type to include "BURST" and "DISTRIBUTED"
  - Create `RefreshConfig` interface with method, timing parameters
  - Create `RefreshState` interface for tracking refresh status
  - Update `SimulationState` to include `refreshConfig` and `refreshState`
  - Remove old refresh types: `RefreshMode`, `HiddenRefreshState`
  - Create default configuration constants
  - _Requirements: 1.4, 1.5, 2.1, 2.2, 3.1, 4.1, 10.1, 10.2, 12.1, 12.2, 12.3, 12.4_

- [ ] 2. Implement refresh scheduler logic and timing analysis
  - [ ] 2.1 Create refresh scheduler module
    - Create `src/store/simulation-store/refresh-scheduler.ts`
    - Implement `shouldRefresh()` function to check if refresh is due
    - Implement `calculateNextRefreshTick()` for both burst and distributed methods
    - Implement `initiateRefresh()` to start refresh operation
    - Implement `processRefreshCycle()` to handle ongoing refresh
    - Implement `completeRefresh()` to finish refresh and schedule next
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.2, 3.3, 3.4, 3.5, 4.2, 4.3, 4.4, 4.5, 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [ ] 2.2 Implement burst refresh logic
    - Handle consecutive row refreshes
    - Track progress through all rows
    - Calculate burst period timing
    - Update memory matrix for all rows
    - _Requirements: 2.1, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  
  - [ ] 2.3 Implement distributed refresh logic with delay logging
    - Handle single row refresh per cycle
    - Calculate distributed interval timing
    - Wrap row counter at 16
    - Schedule next refresh after each row
    - Log when refresh is delayed by ongoing operation
    - Calculate and log delay percentage
    - Track delayed refresh count and statistics
    - Display "Next refresh in: X ticks" countdown
    - _Requirements: 2.2, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 4.9, 4.10, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_
  
  - [ ] 2.4 Create slack time calculator
    - Create `src/store/simulation-store/slack-calculator.ts`
    - Calculate slack time: interval - tRFC
    - Calculate slack percentage
    - Calculate refresh overhead percentage
    - Estimate max burst reads that fit in slack
    - _Requirements: 11.5, 11.6, 11.7, 11.10_
  
  - [ ] 2.5 Create refresh delay logger
    - Create `src/store/simulation-store/refresh-delay-logger.ts`
    - Log refresh delays with tick count
    - Calculate delay as percentage of interval
    - Categorize delays: negligible (<1%), acceptable (1-10%), significant (>10%)
    - Track statistics: delayed count, average delay, max delay
    - Provide statistics getter function
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_

- [ ] 3. Implement refresh priority and preemptive blocking
  - [ ] 3.1 Create operation duration calculator
    - Calculate total duration for read operations (PRECHARGE + ACTIVE + READ + tRP)
    - Calculate total duration for write operations (PRECHARGE + ACTIVE + WRITE + tRP)
    - Account for bank state (if row already active, skip PRECHARGE + ACTIVE)
    - Account for different bank (if different bank, add PRECHARGE time)
    - Return duration in ticks
    - _Requirements: 5.10_
  
  - [ ] 3.2 Implement refresh conflict predictor
    - Create function to predict if operation will conflict with refresh
    - Use formula: (current_tick + operation_duration) >= next_refresh_tick
    - Return true if conflict detected, false otherwise
    - Account for safety margin (e.g., 2-3 ticks buffer)
    - _Requirements: 5.1, 5.2, 5.9, 5.11_
  
  - [ ] 3.3 Add preemptive blocking to operation initiation
    - Check refresh conflict BEFORE starting read operation
    - Check refresh conflict BEFORE starting write operation
    - Block operation if conflict predicted
    - Set CPU state to STALLED when operation blocked
    - Display "REFRESH PRIORITY - OPERATIONS BLOCKED" message
    - _Requirements: 5.3, 5.4, 5.8, 5.9_
  
  - [ ] 3.4 Implement refresh execution priority
    - Execute refresh immediately when due (no waiting)
    - Block all new operations during refresh
    - Never allow operations to delay refresh
    - Add critical error logging if refresh deadline missed
    - _Requirements: 5.5, 5.6, 5.12_
  
  - [ ] 3.5 Handle operation resumption after refresh
    - Resume blocked operations after refresh completes
    - Re-check for conflicts before resuming
    - Clear STALLED state when operations can proceed
    - _Requirements: 5.7_
  
  - [ ] 3.6 Implement bank precharge for refresh
    - Check if all banks are idle before refresh
    - Issue PRECHARGE_ALL if any bank is active
    - Wait for tRP (precharge time) before refresh
    - Proceed with refresh after all banks precharged
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [ ] 4. Create refresh configuration dialog
  - [ ] 4.1 Create dialog component
    - Create `src/components/panels/header-panel/refresh-config-dialog.tsx`
    - Implement dialog with method selection (radio buttons)
    - Add burst period input field
    - Add distributed interval input field
    - Display read-only parameters (retention time, tRFC, total rows)
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 2.5, 3.1, 4.1_
  
  - [ ] 4.2 Implement validation logic with slack calculation
    - Validate burst period >= (totalRows * tRFC)
    - Validate distributed interval <= (retentionTime / totalRows)
    - Validate distributed interval >= tRFC
    - Calculate slack time for distributed: interval - tRFC
    - Calculate slack percentage: (slack / interval) * 100
    - Calculate refresh overhead: (tRFC / interval) * 100
    - Calculate max burst reads that fit in slack time
    - Display error messages for invalid inputs
    - Display slack analysis for distributed refresh
    - Show educational note about delay tolerance (0.3% example)
    - Disable save button when validation fails
    - Show tooltip on disabled save button
    - _Requirements: 1.8, 3.7, 4.2, 4.7, 4.12, 11.1, 11.2, 11.3, 11.5, 11.6, 11.7, 11.10, 11.14_
  
  - [ ] 4.3 Implement save and cancel actions
    - Save configuration to simulation store
    - Close dialog on save
    - Discard changes on cancel
    - Maintain current config on cancel
    - _Requirements: 1.9, 1.10, 15.1, 15.2, 15.3, 15.5_

- [ ] 5. Create refresh config button in header
  - [ ] 5.1 Create button component
    - Create `src/components/panels/header-panel/refresh-config-button.tsx`
    - Add Settings icon and "Refresh Config" label
    - Enable button when tick === 0
    - Disable button when tick > 0
    - Add tooltip explaining enable/disable state
    - _Requirements: 1.1, 1.2, 2.6_
  
  - [ ] 5.2 Integrate with header panel
    - Import RefreshConfigButton in header panel
    - Add button to center section (after SpeedControl)
    - Ensure proper spacing and layout
    - _Requirements: 1.1_

- [ ] 6. Integrate refresh scheduler with FSM
  - [ ] 6.1 Update advanceTick action
    - Import refresh scheduler
    - Check `shouldRefresh()` before processing operations
    - Call `initiateRefresh()` if refresh is due
    - Skip normal operation processing when refresh initiated
    - _Requirements: 5.8, 6.1, 6.2, 6.3, 6.7_
  
  - [ ] 6.2 Update transitionFSM action
    - Handle REFRESH state with refresh scheduler
    - Call `processRefreshCycle()` during refresh
    - Automatically transition states based on refresh progress
    - _Requirements: 6.4, 9.4, 9.5_
  
  - [ ] 6.3 Update reset action
    - Reset refresh state to initial values
    - Maintain refresh configuration (don't reset to defaults)
    - Reset refresh counters and timers
    - _Requirements: 6.7, 12.6, 15.2_

- [ ] 7. Remove manual refresh controls from left panel
  - [ ] 7.1 Remove refresh control section
    - Remove `RefreshControlSection` import from left panel index
    - Remove `RefreshControlSection` component usage
    - Remove refresh-related props from left panel
    - Delete `src/components/panels/left-panel/refresh-control-section.tsx`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_
  
  - [ ] 7.2 Delete refresh control components
    - Delete `src/components/panels/left-panel/refresh-control/` directory
    - Remove `hidden-refresh-info.tsx`
    - Remove `hidden-refresh-progress.tsx`
    - Remove `manual-refresh-trigger.tsx`
    - Remove `refresh-mode-selector.tsx`
    - Remove `refresh-status-display.tsx`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  
  - [ ] 7.3 Update left panel layout
    - Adjust spacing after removing refresh section
    - Ensure proper visual hierarchy
    - Test responsive layout
    - _Requirements: 7.7_

- [ ] 8. Implement burst read operation
  - [ ] 8.1 Add dynamic burst length configuration
    - Add burst length selector to header panel
    - Calculate max burst length based on current column address
    - Disable selector when column === 15
    - Show only valid options (2, 4, 8) based on max burst length
    - Auto-reduce burst length when column changes
    - Display tooltip explaining constraints
    - Store burst length in simulation state
    - Default to 4 reads per burst
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10_
  
  - [ ] 8.2 Implement burst read row boundary validation
    - Calculate maximum burst length based on starting column
    - If column === 15: Block burst (at boundary)
    - If column === 14: Max burst length = 2
    - If column === 13: Max burst length = 3
    - If column === 12: Max burst length = 4
    - If column <= 11: Allow full burst length (up to 8)
    - Display appropriate error/warning message
    - _Requirements: 8.2, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.14_
  
  - [ ] 8.2b Implement burst read logic
    - Create `initiateBurstRead` action in simulation store
    - Read from contiguous column addresses (increment column counter)
    - Stay within same row (no wrapping to next row)
    - Track burst progress (current read / total reads)
    - Store all burst data in array
    - _Requirements: 8.3, 8.4, 8.15, 8.16_
  
  - [ ] 8.3 Calculate burst read duration
    - Extend operation duration calculator for burst reads
    - Calculate: PRECHARGE + ACTIVE + (CL + burst_length * 1 tick)
    - Account for bank state (row already active)
    - Return total duration for entire burst
    - _Requirements: 8.6_
  
  - [ ] 8.4 Add burst read conflict prediction
    - Extend refresh conflict predictor for burst reads
    - Use total burst duration in conflict calculation
    - Block entire burst if any part would conflict with refresh
    - Display "BURST BLOCKED: REFRESH PRIORITY" message
    - _Requirements: 8.7, 8.8_
  
  - [ ] 8.5 Add burst read UI controls
    - Keep "Burst Read" button in operations section
    - Update button to use new burst read logic
    - Display burst progress during operation
    - Show burst results when complete
    - _Requirements: 8.1, 8.10_

- [ ] 9. Remove FSM manual controls
  - [ ] 9.1 Remove FSM control components
    - Search for FSM state selector in left panel
    - Remove FSM manual transition controls
    - Remove any FSM state forcing UI elements
    - _Requirements: 9.1, 9.2_
  
  - [ ] 9.2 Verify automatic FSM transitions
    - Ensure FSM transitions automatically on operations
    - Ensure FSM transitions automatically on refresh
    - Ensure FSM returns to IDLE automatically
    - Remove any manual FSM control actions
    - _Requirements: 9.3, 9.4, 9.5, 9.6_

- [ ] 10. Update status display for refresh with statistics
  - [ ] 10.1 Add refresh status to header status display
    - Import refresh state and config from store
    - Display "Refresh: Idle" when not refreshing
    - Display "Refresh: Burst (X/Y)" during burst refresh
    - Display "Refresh: Row X" during distributed refresh
    - Display "Refresh: Blocking Operations" when blocking
    - Display "Next Refresh: T+X" showing next refresh tick
    - Display "Method: Burst" or "Method: Distributed"
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  
  - [ ] 10.2 Add visual indicators
    - Show spinning refresh icon during active refresh
    - Use purple color scheme for refresh status
    - Show progress for burst refresh
    - _Requirements: 14.1, 14.2, 14.3_
  
  - [ ] 10.3 Add refresh statistics display
    - Show "Next refresh in: X ticks" countdown for distributed
    - Display delayed refresh count
    - Display average delay in ticks and percentage
    - Display max delay observed
    - Show refresh overhead percentage
    - Add tooltip with educational explanation of delays
    - _Requirements: 4.8, 4.10, 15.6, 15.7, 15.8, 15.9_

- [ ] 11. Update visual feedback during refresh and implement CPU registers
  - [ ] 11.1 Update memory block component
    - Show "REFRESHING" badge during refresh
    - Show progress bar for burst refresh
    - Highlight current row during distributed refresh
    - Clear indicators when refresh completes
    - _Requirements: 14.1, 14.2, 14.3, 14.5_
  
  - [ ] 11.2 Implement CPU burst read registers (R0-R7)
    - Create `cpu-registers.tsx` component
    - Display 8 registers labeled R0, R1, R2, R3, R4, R5, R6, R7 (NOT DR0-DR7)
    - Show register values in hexadecimal (0x00-0xFF)
    - Display "0x--" for empty/uninitialized registers
    - Add register state to SimulationState (cpuRegisters object)
    - Initialize all registers to 0 in initial state
    - _Requirements: 17.1, 17.15, 17.16_
  
  - [ ] 11.3 Implement data bus animation
    - Create `data-bus-wire.tsx` component
    - Animate data packet flowing from Memory to CPU
    - Show direction arrow indicating flow direction
    - Display data value on animated packet
    - Use blue color for active data bus
    - Dim/inactive state when not transferring
    - Animation duration: 500ms per transfer
    - _Requirements: 17.2, 17.3, 17.13, 17.19, 17.20, 17.21_
  
  - [ ] 11.4 Integrate data bus animation with single read
    - Trigger data bus animation when read completes
    - Animate data packet from Memory to CPU
    - Update R0 register after animation completes
    - Highlight R0 register briefly after update
    - Clear animation state after completion
    - _Requirements: 17.2, 17.3, 17.4, 17.12, 17.19_
  
  - [ ] 11.5 Integrate data bus animation with burst read
    - Animate sequential data transfers for burst reads
    - Show multiple data packets flowing one after another
    - Update registers R0-R7 sequentially as data arrives
    - Highlight each register as it receives data
    - 600ms per transfer (500ms animation + 100ms gap)
    - Keep all updated registers highlighted for 1 second after burst completes
    - _Requirements: 17.5, 17.6, 17.7, 17.8, 17.9, 17.10, 17.12, 17.14, 17.17, 17.20_
  
  - [ ] 11.6 Add register fade-out animation
    - Fade out old register values when new operation starts
    - Clear old values before writing new ones
    - Smooth transition between operations
    - _Requirements: 17.11, 17.18_
  
  - [ ] 11.7 Update CPU block component
    - Integrate CPURegisters component into CPU block
    - Show "STALLED" indicator when refresh is blocking
    - Display burst progress indicator "Burst: X/Y"
    - Clear indicator when refresh completes
    - Position registers below existing CPU components
    - _Requirements: 14.4, 17.14_
  
  - [ ] 11.8 Update debugger view
    - Show refresh lifecycle steps during refresh
    - Display refresh method and progress
    - _Requirements: 14.6_

- [ ] 12. Add store actions for refresh configuration
  - [ ] 12.1 Create setRefreshConfig action
    - Add action to simulation store
    - Validate configuration before setting
    - Update refresh state when config changes
    - Recalculate next refresh tick if needed
    - _Requirements: 15.1, 15.3_
  
  - [ ] 12.2 Update initial state
    - Set default refresh config in initial state
    - Set initial refresh state
    - Ensure proper initialization
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [ ] 13. Update simulation store state handlers
  - [ ] 13.1 Remove old refresh handlers
    - Remove `handleHiddenRefreshState` if no longer needed
    - Remove `handleRefreshState` if replaced by scheduler
    - Remove old refresh transition functions
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [ ] 13.2 Update operation handlers
    - Ensure read/write handlers check for refresh blocking
    - Ensure operations resume after refresh
    - Handle refresh priority correctly
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.6_

- [ ] 14. Clean up old refresh code
  - [ ] 14.1 Remove old refresh types
    - Remove `RefreshMode` type (AUTO, HIDDEN, SELF)
    - Remove `HiddenRefreshState` interface
    - Remove old refresh-related fields from SimulationState
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  
  - [ ] 14.2 Remove old refresh actions
    - Remove `setRefreshMode` action
    - Remove `initiateHiddenRefresh` action
    - Remove `setTotalRowsToRefresh` action
    - Remove old refresh helper functions
    - _Requirements: 6.1, 6.2, 6.3_
  
  - [ ] 14.3 Remove old refresh constants
    - Remove `INITIAL_HIDDEN_REFRESH` constant
    - Remove old refresh-related constants
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [ ] 15. Implement CPU burst read registers
  - [ ] 15.1 Update simulation state for burst data
    - Add `burstReadData` array to SimulationState
    - Add `burstProgress` counter to SimulationState
    - Initialize burst data array on burst read start
    - Clear burst data array when new burst starts
    - _Requirements: 17.1, 17.6_
  
  - [ ] 15.2 Create burst register display component
    - Create `src/components/circuit/blocks/cpu-block/burst-register-display.tsx`
    - Display register label (DR0-DR7)
    - Display register value in hex (0x00-0xFF)
    - Show empty state (0x--) when no data
    - Highlight register when being updated (isActive)
    - Highlight all registers when burst completes (isHighlighted)
    - Add animation indicator (pulsing dot) during update
    - _Requirements: 17.1, 17.9, 17.11, 17.12, 17.13_
  
  - [ ] 15.3 Update CPU block component
    - Add 8 burst data registers (DR0-DR7) to CPU block
    - Increase CPU block height to accommodate registers
    - Pass burstReadData array to CPU block
    - Pass burstLength and burstProgress to CPU block
    - Display burst progress indicator "Burst: X/Y"
    - Update register displays based on burst progress
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.10_
  
  - [ ] 15.4 Implement burst read data flow
    - Update processBurstRead to append data to burstReadData array
    - Increment burstProgress on each read completion
    - Trigger register update animation on data arrival
    - Fade out old values before showing new ones
    - Highlight updated register briefly
    - _Requirements: 17.6, 17.8, 17.9, 17.14_
  
  - [ ] 15.5 Add data bus animation for burst reads
    - Animate data bus from Memory → CPU direction
    - Show data transfer for each burst item
    - Update CPU registers after bus animation completes
    - Coordinate animation timing with burst progress
    - _Requirements: 17.7, 17.8_
  
  - [ ] 15.6 Handle single read with burst registers
    - Update DR0 register only for single reads
    - Clear other registers (DR1-DR7) for single reads
    - Maintain consistent behavior between single and burst
    - _Requirements: 17.2_

- [ ] 16. Testing and validation
  - [ ] 15.1 Test refresh configuration dialog
    - Test dialog opens when tick === 0
    - Test dialog disabled when tick > 0
    - Test method selection (burst/distributed)
    - Test burst period validation
    - Test distributed interval validation
    - Test save and cancel actions
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10_
  
  - [ ] 15.2 Test burst refresh flow
    - Configure burst refresh with valid period
    - Start simulation and verify burst refresh occurs
    - Verify all rows refreshed consecutively
    - Verify operations blocked during burst
    - Verify next burst scheduled correctly
    - _Requirements: 2.1, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 5.1, 5.2, 5.5_
  
  - [ ] 15.3 Test distributed refresh flow
    - Configure distributed refresh with valid interval
    - Start simulation and verify distributed refresh occurs
    - Verify single row refreshed at intervals
    - Verify minimal operation blocking
    - Verify row counter wraps at 16
    - _Requirements: 2.2, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  
  - [ ] 15.4 Test refresh priority
    - Initiate read operation
    - Trigger refresh during read
    - Verify read completes before refresh
    - Verify refresh blocks next operation
    - Verify operations resume after refresh
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8_
  
  - [ ] 15.5 Test bank precharge during refresh
    - Activate multiple banks
    - Trigger refresh
    - Verify PRECHARGE_ALL issued
    - Verify tRP wait time
    - Verify refresh proceeds after precharge
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_
  
  - [ ] 15.6 Test visual feedback
    - Verify refresh status in header
    - Verify memory block refresh indicators
    - Verify CPU stalled indicator
    - Verify debugger refresh display
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_
  
  - [ ] 15.7 Test configuration persistence
    - Set custom refresh configuration
    - Reset simulation (tick to 0)
    - Verify configuration maintained
    - Start new simulation
    - Verify configuration applied
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_
  
  - [ ] 16.8 Test CPU burst registers
    - Test single read updates DR0 only
    - Test burst length 2 updates DR0-DR1
    - Test burst length 4 updates DR0-DR3
    - Test burst length 8 updates all DR0-DR7
    - Test old values are cleared on new burst
    - Test register highlighting during update
    - Test data bus animation direction
    - Test burst progress indicator display
    - _Requirements: 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8, 17.9, 17.10_
  
  - [ ] 16.9 Test refresh config button state
    - Test button enabled when tick === 0
    - Test button disabled when tick > 0
    - Test button re-enabled after reset
    - Test tooltip shows correct message when disabled
    - Test configuration locked during simulation
    - _Requirements: 1.1, 1.2, 1.3, 1.12, 1.13_
  
  - [ ] 16.10 Test edge cases
    - Test minimum burst period
    - Test maximum distributed interval
    - Test refresh at tick 0 (should not occur)
    - Test rapid reset and start
    - Test refresh with no active banks
    - Test refresh with all banks active
    - Test burst read at column 15 (blocked)
    - Test burst read auto-reduction at row boundary

## Notes

- Tasks should be completed in order as they have dependencies
- Each task should be tested before moving to the next
- Use CodeScene diagnostics and linting after each file modification
- Commit after completing each major task group (1-14)
- Final testing (task 15) should be comprehensive before considering the feature complete
- The refresh system must guarantee no data loss - refresh always takes priority
- Remove all manual refresh controls - the system must be fully automated
