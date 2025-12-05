# Requirements Document: Refresh Automation

## Introduction

This specification defines the automation of SDRAM refresh operations in the simulator based on **modern computer system architecture** (1990s onward). The current implementation requires manual refresh control through the left panel, which is not realistic for SDRAM behavior. This refactoring will implement fully automated refresh managed entirely by the **Memory Controller**, with configurable trigger methods (RAS-Only, CAS-before-RAS, Hidden) and scheduling methods (Burst, Distributed), accessible through a configuration dialog in the header panel. The refresh system will be prioritized to guarantee no read/write operations occur during required refresh times.

**Key Architectural Principle**: In modern systems, refresh is **exclusively managed by the Memory Controller**. The CPU:
- Never participates in refresh decisions
- Never knows when refresh occurs
- Never has conditional logic for refresh
- Only experiences being stalled when attempting operations during refresh
- Has no visibility into refresh state or timing

This reflects real-world SDRAM controller design where the memory controller is a separate hardware component (integrated into chipset or CPU die) that handles all DRAM management including refresh, timing, and arbitration.

**Architecture Reference**: This specification is based on the analysis in `.ai/plan/refresh-architecture-analysis.md`, which details the three refresh triggering methods, bank-aware refresh logic, and implementation complexity for all six possible combinations.

**Memory Architecture**: 4 banks × 16 rows × 16 columns = 1,024 cells (1 KB)
- Bank: 2 bits (0-3)
- Row: 4 bits (0-15)
- Column: 4 bits (0-15)
- Total: 10-bit addressing (0x000 to 0x3FF)

**Timing Units**: All timing values in this specification use **virtual clock ticks**, not real-world nanoseconds or microseconds. The simulator operates on a virtual clock where each tick represents one simulation step. Default values:
- Retention Time: 6400 ticks
- tRFC (Refresh Cycle Time): 6 ticks
- Distributed Interval: 100 ticks (retention_time / 64 rows)

**Trigger Method Clarification**: All three trigger methods (RAS-Only, CBR, Hidden) are **automatically managed by the Memory Controller**. The trigger method only determines the **signaling pattern** used during refresh, not who initiates it. The CPU never participates in refresh decisions regardless of which trigger method is selected.

## Glossary

- **Refresh Trigger Method**: How refresh is initiated (RAS-Only, CAS-before-RAS, or Hidden)
- **Refresh Schedule Method**: When refreshes occur (Burst or Distributed/Interleaved)
- **RAS-Only Refresh**: External controller supplies row address, RAS goes LOW, CAS stays HIGH
- **CAS-before-RAS (CBR) Refresh**: CAS goes LOW before RAS, chip uses internal counter
- **Hidden Refresh**: Refresh piggybacked on READ operation, CAS stays LOW while RAS cycles
- **Burst Refresh**: All rows refreshed consecutively in one long pause (64 operations for 4 banks × 16 rows)
- **Distributed Refresh**: Individual rows refreshed at evenly-spaced intervals (one row per interval)
- **Interleaved Refresh**: Same as distributed refresh, spreads refresh operations across time
- **Refresh Interval**: Time between refresh operations (for distributed) or total refresh period (for burst)
- **Refresh Priority**: The guarantee that refresh operations take precedence over read/write operations
- **Refresh Configuration Dialog**: UI dialog for setting refresh parameters before simulation starts
- **Auto-Refresh**: Automatic refresh triggered by the controller based on timing requirements
- **Memory Controller**: Hardware component responsible for all DRAM management (refresh, timing, arbitration)
- **CPU**: Processing unit that issues read/write requests but has no knowledge of refresh operations
- **Controller-Managed Refresh**: Refresh operations handled entirely by memory controller without CPU involvement
- **Retention Time**: Maximum ticks before memory cells lose data (configurable, default 6400 ticks)
- **tRFC**: Refresh Cycle Time - ticks required to complete one refresh operation (configurable, default 6 ticks)
- **Refresh Counter**: Internal counter in memory controller tracking which row to refresh next (CPU never sees this)
- **Bank-Aware Refresh**: Refresh logic that tracks and refreshes each bank independently
- **Refresh Counter**: Tracks current bank (0-3) and row (0-15) being refreshed
- **Refresh Debt**: Number of rows behind schedule per bank (relevant for Hidden refresh)
- **Slack Time**: Available time for operations between refreshes (interval - tRFC)

## Requirements

### Requirement 1: CPU and Memory Controller Architectural Separation

**User Story:** As a student, I want to understand that the CPU and Memory Controller are separate components in modern systems, so that I can learn how DRAM management is delegated to specialized hardware.

#### Acceptance Criteria

1. WHEN the system is designed, THE Memory_Controller SHALL be the sole component responsible for all refresh operations
2. WHEN the system is designed, THE CPU SHALL have zero knowledge of refresh timing, state, or counters
3. WHEN the system is designed, THE CPU SHALL have zero conditional logic related to refresh
4. WHEN the CPU issues a read/write request, THE CPU SHALL not check or consider refresh state
5. WHEN refresh is due, THE Memory_Controller SHALL block CPU requests without requiring CPU awareness
6. WHEN refresh is in progress, THE Memory_Controller SHALL set CPU_State to "STALLED"
7. WHEN refresh completes, THE Memory_Controller SHALL resume CPU operations automatically
8. WHEN the system displays architecture, THE UI SHALL clearly show Memory Controller as separate hardware from CPU
9. WHEN refresh occurs, THE Memory_Controller SHALL maintain internal refresh counter invisible to CPU
10. WHEN the user views documentation, THE System SHALL explain that CPU never participates in refresh decisions
11. WHEN refresh configuration is changed, THE Memory_Controller SHALL handle all timing calculations without CPU involvement
12. WHEN the simulation runs, THE CPU SHALL only experience: request → [optional stall] → complete (no refresh visibility)
13. WHEN code is implemented, THE CPU_Component SHALL have no imports or references to refresh logic
14. WHEN code is implemented, THE Memory_Controller_Component SHALL encapsulate all refresh state and logic
15. WHEN the system is explained, THE Documentation SHALL state: "This reflects modern architecture (1990s+) where memory controllers are separate hardware"

### Requirement 2: CPU Register Clearing on Read Operations

**User Story:** As a student, I want CPU registers to be cleared before each read operation, so that I can clearly see the data lifecycle and understand that registers don't retain stale data from previous operations.

**Note**: This is a CPU-side operation. The CPU manages its own registers. The Memory Controller has no involvement in CPU register management.

#### Acceptance Criteria

1. WHEN a read operation is initiated, THE System SHALL clear `dataOutputRegister` to 0
2. WHEN a read operation is initiated, THE System SHALL clear `lastReadData` to null
3. WHEN a read operation is initiated, THE System SHALL clear any burst read buffers
4. WHEN registers are cleared, THE CPU_Block SHALL display empty/cleared state visually
5. WHEN registers are cleared, THE CPU_Block SHALL show "---" or grayed out display
6. WHEN a read operation is in progress, THE CPU_Block SHALL maintain cleared register display
7. WHEN a read operation completes, THE System SHALL write received data to `dataOutputRegister`
8. WHEN a read operation completes, THE System SHALL update `lastReadData` with received data
9. WHEN data is written to registers, THE CPU_Block SHALL show data appearing animation
10. WHEN data appears in registers, THE CPU_Block SHALL highlight the new data value

### Requirement 3: Refresh Configuration Dialog (Only When Simulation Not Running)

**User Story:** As a student, I want to configure refresh settings only before starting the simulation (when tick is 0), so that I understand refresh configuration must be set before operations begin, just like real SDRAM initialization.

#### Acceptance Criteria

1. WHEN the simulation tick is 0 (simulation not started or reset), THE Header_Panel SHALL display an enabled "Refresh Config" button
2. WHEN the simulation tick is greater than 0 (simulation running), THE Header_Panel SHALL display a disabled "Refresh Config" button
3. WHEN the user hovers over disabled button, THE Tooltip SHALL display "Reset simulation (tick to 0) to change refresh configuration"
4. WHEN the user clicks the enabled "Refresh Config" button, THE System SHALL open a configuration dialog
5. WHEN the configuration dialog opens, THE Dialog SHALL display the current refresh method (Burst or Distributed)
6. WHEN the configuration dialog opens, THE Dialog SHALL display timing parameters appropriate for the selected method
7. WHEN the user selects "Burst" method, THE Dialog SHALL show "Refresh Period" input (time before burst refresh occurs)
8. WHEN the user selects "Distributed" method, THE Dialog SHALL show "Refresh Interval" input (time between individual row refreshes)
9. WHEN the user changes refresh settings, THE Dialog SHALL validate inputs before allowing save
10. WHEN the user saves valid settings, THE System SHALL apply the new refresh configuration
11. WHEN the user cancels the dialog, THE System SHALL discard changes and keep existing settings
12. WHEN the simulation is reset (tick returns to 0), THE Refresh_Config_Button SHALL become enabled again
13. WHEN the simulation starts (tick becomes > 0), THE System SHALL lock refresh configuration for the duration of the simulation

### Requirement 4: Refresh Trigger Method Selection

**User Story:** As a student, I want to choose between three refresh trigger methods (RAS-Only, CAS-before-RAS, Hidden), so that I can understand how different SDRAM chips implement refresh and the trade-offs between external control, automatic operation, and opportunistic refresh.

#### Acceptance Criteria

1. WHEN the configuration dialog opens, THE Dialog SHALL display "Trigger Method" selection with three options: RAS-Only, CBR, Hidden
2. WHEN the user selects "RAS-Only", THE Dialog SHALL display note "External trigger - CPU/Controller manages refresh counter"
3. WHEN the user selects "CBR" (CAS-before-RAS), THE Dialog SHALL display note "Automatic - Chip uses internal counter"
4. WHEN the user selects "Hidden", THE Dialog SHALL display note "Opportunistic - Requires active READ operations"
5. WHEN RAS-Only is selected, THE System SHALL enable external refresh triggering
6. WHEN CBR is selected, THE System SHALL use automatic internal counter
7. WHEN Hidden is selected, THE System SHALL enable piggyback refresh on READ operations
8. WHEN trigger method is changed, THE System SHALL update UI components accordingly (show/hide trigger button)
9. WHEN trigger method is changed, THE System SHALL recalculate refresh timing and counter management
10. WHEN the simulation is running, THE System SHALL not allow trigger method changes

### Requirement 5: Refresh Schedule Method Selection

**User Story:** As a student, I want to choose between burst and distributed refresh scheduling methods, so that I can understand the trade-offs between these approaches.

#### Acceptance Criteria

1. WHEN the user selects "Burst" refresh method, THE Refresh_System SHALL schedule all row refreshes consecutively
2. WHEN the user selects "Distributed" refresh method, THE Refresh_System SHALL schedule individual row refreshes at evenly-spaced intervals
3. WHEN burst refresh is active, THE Refresh_System SHALL pause all memory operations during the refresh burst
4. WHEN distributed refresh is active, THE Refresh_System SHALL pause memory operations only during individual row refresh cycles
5. WHEN the refresh method is changed, THE System SHALL recalculate refresh timing based on the new method
6. WHEN the simulation is running, THE System SHALL not allow refresh method changes

### Requirement 6: Burst Refresh Timing Configuration

**User Story:** As a student, I want to configure the burst refresh period, so that I can observe how different refresh intervals affect system behavior.

#### Acceptance Criteria

1. WHEN burst refresh is selected, THE Configuration_Dialog SHALL display a "Refresh Period" input field
2. WHEN the user enters a refresh period, THE System SHALL validate it is greater than the minimum required time
3. WHEN the refresh period is set, THE Refresh_System SHALL calculate: refresh_period / total_rows = time_per_row
4. WHEN the refresh period expires, THE Refresh_System SHALL initiate a burst refresh of all rows
5. WHEN burst refresh completes, THE Refresh_System SHALL reset the timer to the configured period
6. WHEN burst refresh is active, THE System SHALL display "BURST REFRESH IN PROGRESS" status
7. WHEN the refresh period input is invalid, THE Dialog SHALL display an error message and prevent saving

### Requirement 7: Distributed Refresh Timing Configuration

**User Story:** As a student, I want to configure the distributed refresh interval based on real SDRAM timing (retention_time / total_rows), so that I can observe how frequent small pauses compare to infrequent long pauses and understand the "daily chores" approach.

#### Acceptance Criteria

1. WHEN distributed refresh is selected, THE Configuration_Dialog SHALL display a "Refresh Interval" input field
2. WHEN distributed refresh is selected, THE Configuration_Dialog SHALL calculate and display default interval as: retention_time / total_rows (e.g., 6400 ticks / 64 rows = 100 ticks)
3. WHEN the user enters a refresh interval, THE System SHALL validate it allows all rows to be refreshed within retention time
4. WHEN the refresh interval is set, THE Refresh_System SHALL schedule one row refresh every interval period
5. WHEN a refresh interval expires, THE Refresh_System SHALL refresh exactly one row (takes tRFC ticks, default 6 ticks)
6. WHEN all rows have been refreshed, THE Refresh_System SHALL wrap the row counter to 0 and continue
7. WHEN distributed refresh is active, THE System SHALL display "REFRESH ROW {N}" status during each refresh
8. WHEN distributed refresh is active, THE System SHALL show "Next refresh in: X ticks" countdown
9. WHEN a burst read is in progress and refresh timer expires, THE Refresh_System SHALL wait for burst to complete (delay is acceptable)
10. WHEN refresh is delayed by operation, THE System SHALL log delay duration (for educational purposes)
11. WHEN the refresh interval input is invalid, THE Dialog SHALL display an error message and prevent saving
12. WHEN distributed refresh is configured, THE Dialog SHALL display "Refresh overhead: X%" showing percentage of time spent refreshing

### Requirement 8: Memory Controller Refresh Priority and Preemptive Blocking

**User Story:** As a student, I want to see how the Memory Controller manages refresh priority with early prediction, so that I can observe realistic SDRAM behavior where data integrity is absolutely guaranteed and no row ever misses its refresh deadline.

**Architectural Note**: All prediction, blocking, and arbitration logic resides in the **Memory Controller**. The CPU simply issues requests and receives responses. The CPU has no knowledge that blocking is due to refresh.

#### Acceptance Criteria

1. WHEN the CPU requests a read operation, THE Memory_Controller SHALL predict if refresh will be due before operation completes
2. WHEN the CPU requests a write operation, THE Memory_Controller SHALL predict if refresh will be due before operation completes
3. WHEN an operation would conflict with upcoming refresh, THE Memory_Controller SHALL block the operation from starting
4. WHEN an operation is blocked by upcoming refresh, THE Memory_Controller SHALL set CPU_State to "STALLED"
5. WHEN refresh is due, THE Memory_Controller SHALL execute refresh immediately without waiting for operations
6. WHEN refresh is in progress, THE Memory_Controller SHALL block all new CPU operation requests
7. WHEN refresh completes, THE Memory_Controller SHALL allow blocked operations to proceed
8. WHEN refresh is blocking operations, THE Memory_Controller SHALL display visual indicator "REFRESH PRIORITY - OPERATIONS BLOCKED"
9. WHEN the controller predicts refresh conflict, THE Memory_Controller SHALL never allow an operation to start that would miss refresh deadline
10. WHEN calculating operation time, THE Memory_Controller SHALL include all phases: PRECHARGE + ACTIVE + READ/WRITE + tRP
11. WHEN predicting refresh conflict, THE Memory_Controller SHALL use formula: (current_tick + operation_duration) >= next_refresh_tick
12. WHEN refresh deadline is missed, THE Memory_Controller SHALL log a critical error (this should never happen)
13. WHEN the CPU is stalled, THE CPU SHALL have no visibility into why it's stalled (could be refresh, could be bank conflict, etc.)
14. WHEN operations resume, THE CPU SHALL simply continue without knowing refresh occurred

### Requirement 9: Automatic Refresh Scheduling

**User Story:** As a developer, I want the refresh system to operate automatically without manual intervention, so that the simulation accurately reflects real SDRAM behavior.

#### Acceptance Criteria

1. WHEN the simulation starts (tick > 0), THE Refresh_System SHALL automatically begin scheduling refreshes
2. WHEN the simulation is running, THE Refresh_System SHALL not require user interaction to trigger refreshes
3. WHEN the configured refresh timing is reached, THE Refresh_System SHALL automatically initiate refresh
4. WHEN refresh is initiated, THE Refresh_System SHALL use CAS-before-RAS (CBR) signaling
5. WHEN refresh completes, THE Refresh_System SHALL automatically schedule the next refresh
6. WHEN the simulation is paused, THE Refresh_System SHALL maintain refresh timing state
7. WHEN the simulation is reset, THE Refresh_System SHALL reset refresh counters and timers

### Requirement 10: RAS-Only Refresh Signaling Pattern Implementation

**User Story:** As a student, I want to observe the RAS-Only refresh signaling pattern, so that I can understand how the Memory Controller supplies row addresses during refresh and observe the address bus carrying bank and row information.

**Note**: RAS-Only is a signaling pattern, NOT a manual trigger. The Memory Controller automatically manages all refresh timing and execution. The difference from CBR is that the controller supplies the row address on the address bus instead of the DRAM chip using an internal counter.

#### Acceptance Criteria

1. WHEN RAS-Only trigger method is selected, THE Memory_Controller SHALL automatically trigger refresh based on timing
2. WHEN RAS-Only trigger method is selected, THE Controller_Block SHALL display current refresh bank counter (0-3)
3. WHEN RAS-Only trigger method is selected, THE Controller_Block SHALL display current refresh row counter (0-15)
4. WHEN refresh timing is reached, THE Memory_Controller SHALL automatically initiate refresh
5. WHEN refresh is triggered, THE Controller SHALL place bank address (2 bits) and row address (4 bits) on address bus
6. WHEN refresh is triggered, THE Controller SHALL set RAS to LOW and keep CAS HIGH
7. WHEN refresh completes, THE Memory_Controller SHALL increment row counter (0-15, wraps to 0)
8. WHEN row counter wraps to 0, THE Memory_Controller SHALL increment bank counter (0-3, wraps to 0)
9. WHEN refresh is in progress, THE Address_Bus SHALL display "Bank X, Row Y"
10. WHEN refresh completes, THE Memory_Block SHALL highlight the refreshed row in the refreshed bank
11. WHEN RAS-Only is active, THE Animation SHALL show: Controller → [Address Bus: Bank X, Row Y] → DRAM Bank X
12. WHEN all 16 rows in a bank are refreshed, THE Memory_Controller SHALL move to next bank
13. WHEN all 4 banks are refreshed (64 total operations), THE Counters SHALL wrap back to Bank 0, Row 0
14. WHEN RAS-Only trigger method is selected, THE CPU_Block SHALL NOT show any refresh-related controls

### Requirement 11: CAS-before-RAS (CBR) Automatic Refresh Implementation

**User Story:** As a student, I want to observe automatic refresh using CAS-before-RAS signaling, so that I can understand how SDRAM chips manage refresh internally without external address control.

#### Acceptance Criteria

1. WHEN CBR trigger method is selected, THE System SHALL automatically trigger refresh based on timing
2. WHEN CBR refresh is triggered, THE Controller SHALL set CAS to LOW first, then RAS to LOW
3. WHEN CBR refresh is triggered, THE Address_Bus SHALL not be used (internal counter)
4. WHEN CBR refresh is in progress, THE System SHALL use internal bank counter (0-3) and row counter (0-15)
5. WHEN CBR refresh completes, THE System SHALL automatically increment internal row counter
6. WHEN internal row counter reaches 15, THE System SHALL wrap to 0 and increment bank counter
7. WHEN CBR refresh is active, THE Memory_Block SHALL display "Refreshing Bank X, Row Y (Internal Counter)"
8. WHEN CBR refresh is active, THE Animation SHALL show: Controller → [CAS LOW → RAS LOW] → DRAM (internal)
9. WHEN all banks are refreshed (64 operations), THE Internal_Counters SHALL wrap back to Bank 0, Row 0
10. WHEN CBR is selected, THE CPU_Block SHALL not show trigger button
11. WHEN CBR is selected, THE Status_Display SHALL show "Automatic (Internal Counter)"
12. WHEN CBR refresh must occur, THE System SHALL precharge all banks before refresh

### Requirement 12: Hidden Refresh (Piggyback) Implementation

**User Story:** As a student, I want to observe hidden refresh that occurs during READ operations, so that I can understand opportunistic refresh and see how data remains valid while refresh happens.

#### Acceptance Criteria

1. WHEN Hidden trigger method is selected, THE System SHALL only refresh during READ operations
2. WHEN a READ operation completes, THE System SHALL check if refresh is due for the accessed bank
3. WHEN refresh is due and READ completes, THE System SHALL extend the read cycle to perform refresh
4. WHEN hidden refresh occurs, THE System SHALL keep CAS LOW (data valid) and cycle RAS
5. WHEN hidden refresh occurs, THE System SHALL preserve read data in output register
6. WHEN hidden refresh occurs, THE System SHALL refresh the next row in the currently accessed bank
7. WHEN hidden refresh completes, THE System SHALL increment per-bank refresh counter for that bank
8. WHEN Hidden refresh is active, THE System SHALL maintain separate refresh counters for each bank: [B0:R?, B1:R?, B2:R?, B3:R?]
9. WHEN a bank is never read, THE System SHALL track "refresh debt" for that bank
10. WHEN refresh debt exceeds threshold (e.g., 5 rows), THE System SHALL display warning "Bank X refresh debt: Y rows"
11. WHEN refresh debt is critical (e.g., 10 rows), THE System SHALL force a read to that bank to trigger refresh
12. WHEN hidden refresh is active, THE Animation SHALL show: READ Bank X → [Data Valid, CAS LOW] → [RAS Cycle] → Refresh Row Y in Bank X
13. WHEN hidden refresh is active, THE Memory_Block SHALL show "Hidden Refresh: Bank X, Row Y (During Read)"
14. WHEN Hidden is selected and no reads occur, THE System SHALL display warning "Hidden refresh requires READ operations"
15. WHEN Hidden is selected, THE Status_Display SHALL show per-bank refresh progress: "B0:R3, B1:R7, B2:R2, B3:R5"

### Requirement 13: Bank-Aware Refresh Counter Management

**User Story:** As a student, I want to see how refresh counters track which bank and row to refresh next, so that I can understand the sequential refresh pattern across all banks.

#### Acceptance Criteria

1. WHEN refresh system initializes, THE System SHALL create refresh counters: currentBank (0-3), currentRow (0-15)
2. WHEN RAS-Only or CBR refresh completes, THE System SHALL increment currentRow
3. WHEN currentRow reaches 15 and increments, THE System SHALL wrap to 0 and increment currentBank
4. WHEN currentBank reaches 3 and increments, THE System SHALL wrap to 0
5. WHEN Hidden refresh is active, THE System SHALL maintain per-bank counters: hiddenRefreshCounters[4]
6. WHEN Hidden refresh occurs in Bank 2, THE System SHALL only increment hiddenRefreshCounters[2]
7. WHEN burst refresh is active, THE System SHALL refresh all banks sequentially: B0:R0-15, B1:R0-15, B2:R0-15, B3:R0-15
8. WHEN distributed refresh is active, THE System SHALL refresh one row at a time across all banks
9. WHEN refresh counter display is shown, THE Display SHALL show "Bank X, Row Y" format
10. WHEN total refresh operations are calculated, THE System SHALL show "64 operations (4 banks × 16 rows)"

### Requirement 14: Refresh Visualization with Bank Highlighting

**User Story:** As a student, I want to see which bank and row are being refreshed with clear visual indicators, so that I can track refresh progress across all memory banks.

#### Acceptance Criteria

1. WHEN Bank 0 is being refreshed, THE Memory_Block SHALL highlight Bank 0 indicator
2. WHEN Row 5 in Bank 0 is being refreshed, THE Memory_Block SHALL highlight Row 5 in Bank 0's display
3. WHEN displaying Bank 1 and Bank 0 is being refreshed, THE System SHALL show indicator "Refreshing Bank 0, Row X"
4. WHEN burst refresh is active, THE System SHALL show progress "Refreshing all banks: Bank X, Row Y (Z/64)"
5. WHEN distributed refresh is active, THE System SHALL show "Next: Bank X, Row Y"
6. WHEN Hidden refresh is active, THE System SHALL show per-bank status "B0:R3, B1:R7, B2:R2, B3:R5"
7. WHEN refresh completes in a bank, THE System SHALL briefly flash that bank indicator
8. WHEN all rows in a bank are refreshed, THE System SHALL show completion indicator for that bank

### Requirement 15: Remove Manual Refresh Controls

**User Story:** As a student, I want the refresh system to be fully automated, so that I don't have to manually manage refresh operations.

#### Acceptance Criteria

1. WHEN the left panel is displayed, THE Left_Panel SHALL not show refresh mode selector
2. WHEN the left panel is displayed, THE Left_Panel SHALL not show refresh status display
3. WHEN the left panel is displayed, THE Left_Panel SHALL not show hidden refresh info section
4. WHEN the left panel is displayed, THE Left_Panel SHALL not show hidden refresh progress
5. WHEN the left panel is displayed, THE Left_Panel SHALL not show manual refresh trigger button
6. WHEN the left panel is displayed, THE Left_Panel SHALL not show any refresh control components
7. WHEN the refresh control section is removed, THE Left_Panel SHALL maintain proper layout and spacing

### Requirement 16: Burst Read Operation with Dynamic Row Boundary Constraints

**User Story:** As a student, I want to perform burst read operations on contiguous addresses within a single row with automatic burst length adjustment, so that I can observe how SDRAM efficiently reads sequential data and understand row boundary limitations.

#### Acceptance Criteria

1. WHEN the operations section is displayed, THE Operations_Section SHALL show a "Burst Read" button
2. WHEN the user selects a column address, THE Burst_Length_Selector SHALL automatically update its maximum value
3. WHEN the selected column is 15, THE Burst_Length_Selector SHALL be disabled and show "N/A"
4. WHEN the selected column is 14, THE Burst_Length_Selector SHALL show maximum value of 2
5. WHEN the selected column is 13, THE Burst_Length_Selector SHALL show maximum value of 3
6. WHEN the selected column is 12, THE Burst_Length_Selector SHALL show maximum value of 4
7. WHEN the selected column is 8-11, THE Burst_Length_Selector SHALL show maximum value of 8
8. WHEN the selected column is 0-7, THE Burst_Length_Selector SHALL show maximum value of 8
9. WHEN the user changes column address, THE System SHALL automatically reduce burst length if current value exceeds new maximum
10. WHEN burst length is auto-reduced, THE System SHALL display tooltip "Burst length reduced to X (row boundary)"
11. WHEN the user clicks "Burst Read", THE System SHALL validate the burst can fit within the current row
12. WHEN burst read is initiated, THE System SHALL read from contiguous column addresses in the same row
13. WHEN burst read is initiated, THE System SHALL calculate total duration for all reads in the burst
14. WHEN burst read would conflict with refresh, THE System SHALL block the entire burst operation
15. WHEN burst read is blocked by refresh, THE System SHALL display "BURST BLOCKED: REFRESH PRIORITY"
16. WHEN burst read completes, THE System SHALL return data for all addresses in the burst
17. WHEN burst read is in progress, THE System SHALL display progress (e.g., "Burst: 3/8")

### Requirement 17: Remove FSM Manual Control

**User Story:** As a developer, I want the FSM to operate automatically, so that state transitions are driven by timing and refresh requirements rather than manual control.

#### Acceptance Criteria

1. WHEN the left panel is displayed, THE Left_Panel SHALL not show FSM state selector
2. WHEN the left panel is displayed, THE Left_Panel SHALL not show manual FSM transition controls
3. WHEN FSM manual controls are removed, THE FSM SHALL transition states automatically based on operations and refresh timing
4. WHEN an operation is initiated, THE FSM SHALL automatically transition through required states
5. WHEN refresh is due, THE FSM SHALL automatically transition to REFRESH or HIDDEN_REFRESH state
6. WHEN operations complete, THE FSM SHALL automatically return to IDLE state

### Requirement 18: Refresh Status Display

**User Story:** As a student, I want to see the current refresh status, so that I can understand when and why refresh operations are occurring.

#### Acceptance Criteria

1. WHEN refresh is not active, THE Status_Display SHALL show "Refresh: Idle"
2. WHEN burst refresh is in progress, THE Status_Display SHALL show "Refresh: Burst ({rows_done}/{total_rows})"
3. WHEN distributed refresh is active, THE Status_Display SHALL show "Refresh: Row {current_row}"
4. WHEN refresh is blocking operations, THE Status_Display SHALL show "Refresh: Blocking Operations"
5. WHEN the next refresh is scheduled, THE Status_Display SHALL show "Next Refresh: T+{ticks}"
6. WHEN refresh method is burst, THE Status_Display SHALL show "Method: Burst"
7. WHEN refresh method is distributed, THE Status_Display SHALL show "Method: Distributed"

### Requirement 19: Timing Validation Based on Physical Constraints and Slack Calculation

**User Story:** As a student, I want the system to prevent invalid timing configurations based on real SDRAM physics and show me the "slack" time available, so that I understand the relationship between operation timing and refresh requirements.

#### Acceptance Criteria

1. WHEN burst refresh period is less than (total_rows * tRFC), THE Dialog SHALL display error "Period too short for burst refresh"
2. WHEN distributed refresh interval is greater than (retention_time / total_rows), THE Dialog SHALL display error "Interval too long, data loss will occur"
3. WHEN distributed refresh interval is less than tRFC, THE Dialog SHALL display error "Interval shorter than refresh cycle time"
4. WHEN burst refresh period is configured, THE System SHALL ensure period >> (max_burst_read_time * expected_operations)
5. WHEN distributed refresh interval is configured, THE System SHALL calculate slack time: interval - tRFC
6. WHEN distributed refresh interval is configured, THE Dialog SHALL display "Available time for operations: X ns (Y% of interval)"
7. WHEN slack time is calculated, THE Dialog SHALL show "Max burst reads that fit: Z" (slack / max_burst_duration)
8. WHEN the user enters refresh timing, THE Dialog SHALL display calculated safety margin in ticks
9. WHEN safety margin is less than 100 ticks, THE Dialog SHALL display warning "Low safety margin - operations may be frequently blocked"
10. WHEN distributed refresh is selected, THE Dialog SHALL display "Refresh overhead: X%" calculated as (tRFC / interval * 100)
11. WHEN timing values are valid, THE Dialog SHALL enable the "Save" button
12. WHEN timing values are invalid, THE Dialog SHALL disable the "Save" button
13. WHEN the user hovers over a disabled "Save" button, THE Dialog SHALL show tooltip with validation error
14. WHEN timing is valid, THE Dialog SHALL display educational note: "Delaying refresh by one operation (~8 ticks) is acceptable within the interval"

### Requirement 20: Default Refresh Configuration

**User Story:** As a student, I want sensible default refresh settings, so that I can start learning without needing to understand all timing parameters immediately.

#### Acceptance Criteria

1. WHEN the system initializes, THE Refresh_System SHALL default to "Distributed" method
2. WHEN the system initializes, THE Refresh_System SHALL calculate default interval as: retention_time / total_rows (e.g., 6400 / 64 = 100 ticks per row)
3. WHEN the system initializes, THE Refresh_System SHALL set retention time to 6400 ticks (default)
4. WHEN the system initializes, THE Refresh_System SHALL set tRFC to 6 ticks (default)
5. WHEN the user opens the config dialog for the first time, THE Dialog SHALL display these default values
6. WHEN the user resets the simulation, THE Refresh_System SHALL maintain the configured settings (not reset to defaults)

### Requirement 21: Bank-Aware Refresh Precharge Requirements

**User Story:** As a student, I want to understand how refresh interacts with multiple banks, so that I can learn about bank management in SDRAM.

#### Acceptance Criteria

1. WHEN refresh is initiated, THE Refresh_System SHALL check if all banks are idle
2. WHEN any bank is active during refresh initiation, THE Refresh_System SHALL issue PRECHARGE_ALL command
3. WHEN PRECHARGE_ALL is issued, THE Refresh_System SHALL wait for tRP (precharge time)
4. WHEN all banks are precharged, THE Refresh_System SHALL proceed with refresh operation
5. WHEN refresh completes, THE Refresh_System SHALL allow banks to be activated again
6. WHEN distributed refresh is active, THE Refresh_System SHALL minimize bank precharge overhead by timing refreshes during idle periods

### Requirement 22: Visual Feedback During Refresh

**User Story:** As a student, I want clear visual feedback during refresh operations, so that I can observe what is happening in the memory system.

#### Acceptance Criteria

1. WHEN refresh is in progress, THE Memory_Block SHALL display "REFRESHING" badge
2. WHEN burst refresh is active, THE Memory_Block SHALL show progress bar indicating rows refreshed
3. WHEN distributed refresh is active, THE Memory_Block SHALL highlight the current row being refreshed
4. WHEN refresh is blocking operations, THE CPU_Block SHALL display "STALLED" indicator
5. WHEN refresh completes, THE Memory_Block SHALL clear refresh indicators
6. WHEN the debugger view is active, THE Debugger SHALL show refresh lifecycle steps

### Requirement 23: Refresh Delay Logging for Educational Purposes

**User Story:** As a student, I want to see when refresh operations are delayed by ongoing operations, so that I can understand the "slack" concept and see that small delays are acceptable.

#### Acceptance Criteria

1. WHEN a refresh timer expires during an operation, THE System SHALL log "Refresh delayed: waiting for operation to complete"
2. WHEN refresh executes after a delay, THE System SHALL log delay duration in ticks
3. WHEN refresh delay is logged, THE System SHALL calculate delay percentage: (delay / refresh_interval * 100)
4. WHEN delay percentage is less than 1%, THE System SHALL log "Delay negligible: X% of interval"
5. WHEN delay percentage is greater than 10%, THE System SHALL log warning "Significant delay: X% of interval"
6. WHEN distributed refresh is active, THE System SHALL maintain a running count of delayed refreshes
7. WHEN the user views refresh statistics, THE System SHALL display "Average delay: X ticks (Y% of interval)"
8. WHEN the user views refresh statistics, THE System SHALL display "Max delay observed: X ticks"
9. WHEN refresh delay logging is active, THE System SHALL display delays in debugger view

### Requirement 24: Refresh Deadline Monitoring

**User Story:** As a developer, I want the system to detect and log if a refresh deadline is ever missed, so that I can identify bugs in the refresh priority system.

#### Acceptance Criteria

1. WHEN refresh executes, THE Refresh_System SHALL check if current tick > next refresh tick
2. WHEN refresh deadline is missed, THE Refresh_System SHALL log a critical error to console
3. WHEN refresh deadline is missed, THE Error_Log SHALL include current tick and expected refresh tick
4. WHEN refresh deadline is missed, THE System SHALL still execute the refresh (data recovery attempt)
5. WHEN the system is functioning correctly, THE Refresh_System SHALL never miss a deadline (this error should never occur)

### Requirement 25: CPU Burst Read Registers with Data Bus Animation

**User Story:** As a student, I want to see burst read data stored in CPU registers (R0-R7) with animated data transfer from memory, so that I can observe how sequential data flows through the data bus and gets stored in CPU registers.

#### Acceptance Criteria

1. WHEN the CPU block is displayed, THE CPU_Block SHALL show 8 data registers labeled R0, R1, R2, R3, R4, R5, R6, R7 (NOT DR0-DR7)
2. WHEN a single read operation starts, THE System SHALL animate data transfer on the data bus from Memory to CPU
3. WHEN data bus animation is active, THE Data_Bus_Wire SHALL show animated flow in direction: Memory → CPU
4. WHEN data bus animation completes, THE CPU SHALL update R0 register with the read data
5. WHEN a burst read of length 2 starts, THE System SHALL animate 2 sequential data transfers on the data bus
6. WHEN burst read of length 2 completes, THE CPU_Block SHALL update R0 and R1 registers sequentially
7. WHEN a burst read of length 4 starts, THE System SHALL animate 4 sequential data transfers on the data bus
8. WHEN burst read of length 4 completes, THE CPU_Block SHALL update R0, R1, R2, R3 registers sequentially
9. WHEN a burst read of length 8 starts, THE System SHALL animate 8 sequential data transfers on the data bus
10. WHEN burst read of length 8 completes, THE CPU_Block SHALL update all 8 registers (R0-R7) sequentially
11. WHEN new burst read data arrives, THE CPU_Block SHALL erase old register values before writing new ones
12. WHEN each burst read item completes, THE Corresponding_Register SHALL highlight briefly with animation
13. WHEN data is being transferred, THE Active_Data_Bus_Wire SHALL pulse or flow with visual animation
14. WHEN burst read is in progress, THE CPU_Block SHALL show progress indicator "Burst: X/Y"
15. WHEN registers are updated, THE Register_Display SHALL show hexadecimal value (0x00-0xFF)
16. WHEN no data has been read yet, THE Registers SHALL display "0x--" or empty state
17. WHEN burst read completes, THE All_Updated_Registers SHALL remain highlighted for 1 second
18. WHEN a new operation starts, THE Old_Register_Values SHALL fade out before new values appear
19. WHEN single read completes, THE Data_Bus_Animation SHALL show one data packet flowing from Memory to CPU
20. WHEN burst read completes, THE Data_Bus_Animation SHALL show multiple data packets flowing sequentially
21. WHEN data bus is not active, THE Data_Bus_Wire SHALL appear in inactive/dim state

### Requirement 26: Configuration Persistence

**User Story:** As a student, I want my refresh configuration to persist during the session, so that I don't have to reconfigure it every time I reset the simulation.

#### Acceptance Criteria

1. WHEN the user saves refresh configuration, THE System SHALL store settings in simulation state
2. WHEN the simulation is reset (tick returns to 0), THE System SHALL maintain refresh configuration
3. WHEN the user changes refresh settings, THE System SHALL apply them to the next simulation run
4. WHEN the page is refreshed, THE System SHALL reset to default configuration (no localStorage persistence)
5. WHEN the configuration dialog opens, THE Dialog SHALL display the current active configuration


## Architectural Summary: CPU vs Memory Controller

This specification implements the modern computer architecture (1990s onward) where:

### Memory Controller Responsibilities
- **Refresh Management**: All refresh timing, scheduling, and execution
- **Refresh Counter**: Maintains internal counter for which row to refresh next
- **Arbitration**: Decides when to block CPU requests for refresh
- **Prediction**: Calculates if operations would conflict with refresh
- **Bank Management**: Handles PRECHARGE_ALL before refresh
- **Timing Control**: Manages all DRAM timing parameters (tRFC, tRP, tRCD, CL, etc.)
- **Signal Generation**: Generates RAS, CAS, WE signals for refresh

### CPU Responsibilities
- **Request Generation**: Issues read/write requests with addresses
- **Data Processing**: Processes data returned from memory
- **Register Management**: Manages its own internal registers
- **Stall Handling**: Waits when controller signals STALLED (without knowing why)

### What CPU Does NOT Do
- ❌ Check refresh timing
- ❌ Maintain refresh counters
- ❌ Make refresh decisions
- ❌ Know when refresh occurs
- ❌ Have conditional logic for refresh
- ❌ Participate in refresh arbitration
- ❌ See refresh state or configuration

### Component Separation in Code
```
CPU Component:
  - Issues requests
  - Receives responses
  - No refresh imports
  - No refresh state
  
Memory Controller Component:
  - Receives CPU requests
  - Manages refresh state
  - Blocks requests when needed
  - Returns responses to CPU
  - Encapsulates all refresh logic
```

This separation reflects real hardware where the memory controller is a distinct chip (or integrated into the CPU die but logically separate) that handles all DRAM complexity, freeing the CPU to focus on computation.
