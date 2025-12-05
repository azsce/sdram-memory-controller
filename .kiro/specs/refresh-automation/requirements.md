# Requirements Document: Refresh Automation

## Introduction

This specification defines the automation of SDRAM refresh operations in the simulator. The current implementation requires manual refresh control through the left panel, which is not realistic for SDRAM behavior. This refactoring will implement fully automated refresh with configurable methods (burst vs. distributed/interleaved) and timing parameters, accessible through a configuration dialog in the header panel. The refresh system will be prioritized to guarantee no read/write operations occur during required refresh times, and the FSM control will be removed in favor of automatic scheduling.

## Glossary

- **Refresh Method**: The strategy for scheduling refresh operations (Burst or Distributed/Interleaved)
- **Burst Refresh**: All rows refreshed consecutively in one long pause
- **Distributed Refresh**: Individual rows refreshed at evenly-spaced intervals
- **Interleaved Refresh**: Same as distributed refresh, spreads refresh operations across time
- **Refresh Interval**: Time between refresh operations (for distributed) or total refresh period (for burst)
- **Refresh Priority**: The guarantee that refresh operations take precedence over read/write operations
- **Refresh Configuration Dialog**: UI dialog for setting refresh parameters before simulation starts
- **Auto-Refresh**: Automatic refresh triggered by the controller based on timing requirements
- **CAS-before-RAS (CBR)**: The refresh triggering method where CAS goes low before RAS
- **Retention Time**: Maximum time before memory cells lose data (typically 64ms)
- **tRFC**: Refresh Cycle Time - time required to complete one refresh operation

## Requirements

### Requirement 1: Refresh Configuration Dialog (Only When Simulation Not Running)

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

### Requirement 2: Refresh Method Selection

**User Story:** As a student, I want to choose between burst and distributed refresh methods, so that I can understand the trade-offs between these approaches.

#### Acceptance Criteria

1. WHEN the user selects "Burst" refresh method, THE Refresh_System SHALL schedule all row refreshes consecutively
2. WHEN the user selects "Distributed" refresh method, THE Refresh_System SHALL schedule individual row refreshes at evenly-spaced intervals
3. WHEN burst refresh is active, THE Refresh_System SHALL pause all memory operations during the refresh burst
4. WHEN distributed refresh is active, THE Refresh_System SHALL pause memory operations only during individual row refresh cycles
5. WHEN the refresh method is changed, THE System SHALL recalculate refresh timing based on the new method
6. WHEN the simulation is running, THE System SHALL not allow refresh method changes

### Requirement 3: Burst Refresh Timing Configuration

**User Story:** As a student, I want to configure the burst refresh period, so that I can observe how different refresh intervals affect system behavior.

#### Acceptance Criteria

1. WHEN burst refresh is selected, THE Configuration_Dialog SHALL display a "Refresh Period" input field
2. WHEN the user enters a refresh period, THE System SHALL validate it is greater than the minimum required time
3. WHEN the refresh period is set, THE Refresh_System SHALL calculate: refresh_period / total_rows = time_per_row
4. WHEN the refresh period expires, THE Refresh_System SHALL initiate a burst refresh of all rows
5. WHEN burst refresh completes, THE Refresh_System SHALL reset the timer to the configured period
6. WHEN burst refresh is active, THE System SHALL display "BURST REFRESH IN PROGRESS" status
7. WHEN the refresh period input is invalid, THE Dialog SHALL display an error message and prevent saving

### Requirement 4: Distributed Refresh Timing Configuration

**User Story:** As a student, I want to configure the distributed refresh interval based on real SDRAM timing (retention_time / total_rows), so that I can observe how frequent small pauses compare to infrequent long pauses and understand the "daily chores" approach.

#### Acceptance Criteria

1. WHEN distributed refresh is selected, THE Configuration_Dialog SHALL display a "Refresh Interval" input field
2. WHEN distributed refresh is selected, THE Configuration_Dialog SHALL calculate and display default interval as: retention_time / total_rows (e.g., 64ms / 16 = 4ms)
3. WHEN the user enters a refresh interval, THE System SHALL validate it allows all rows to be refreshed within retention time
4. WHEN the refresh interval is set, THE Refresh_System SHALL schedule one row refresh every interval period
5. WHEN a refresh interval expires, THE Refresh_System SHALL refresh exactly one row (takes tRFC time, typically 60ns)
6. WHEN all rows have been refreshed, THE Refresh_System SHALL wrap the row counter to 0 and continue
7. WHEN distributed refresh is active, THE System SHALL display "REFRESH ROW {N}" status during each refresh
8. WHEN distributed refresh is active, THE System SHALL show "Next refresh in: X ticks" countdown
9. WHEN a burst read is in progress and refresh timer expires, THE Refresh_System SHALL wait for burst to complete (delay is acceptable)
10. WHEN refresh is delayed by operation, THE System SHALL log delay duration (for educational purposes)
11. WHEN the refresh interval input is invalid, THE Dialog SHALL display an error message and prevent saving
12. WHEN distributed refresh is configured, THE Dialog SHALL display "Refresh overhead: X%" showing percentage of time spent refreshing

### Requirement 5: Refresh Priority and Preemptive Blocking

**User Story:** As a student, I want refresh operations to always take priority with early prediction, so that I can observe realistic SDRAM behavior where data integrity is absolutely guaranteed and no row ever misses its refresh deadline.

#### Acceptance Criteria

1. WHEN a read operation is requested, THE Refresh_System SHALL predict if refresh will be due before operation completes
2. WHEN a write operation is requested, THE Refresh_System SHALL predict if refresh will be due before operation completes
3. WHEN an operation would conflict with upcoming refresh, THE Refresh_System SHALL block the operation from starting
4. WHEN an operation is blocked by upcoming refresh, THE CPU_State SHALL be set to "STALLED"
5. WHEN refresh is due, THE Refresh_System SHALL execute immediately without waiting for operations
6. WHEN refresh is in progress, THE Refresh_System SHALL block all new operation requests
7. WHEN refresh completes, THE Refresh_System SHALL allow blocked operations to proceed
8. WHEN refresh is blocking operations, THE System SHALL display a visual indicator showing "REFRESH PRIORITY - OPERATIONS BLOCKED"
9. WHEN the system predicts refresh conflict, THE System SHALL never allow an operation to start that would miss refresh deadline
10. WHEN calculating operation time, THE System SHALL include all phases: PRECHARGE + ACTIVE + READ/WRITE + tRP
11. WHEN predicting refresh conflict, THE System SHALL use formula: (current_tick + operation_duration) >= next_refresh_tick
12. WHEN refresh deadline is missed, THE System SHALL log a critical error (this should never happen)

### Requirement 6: Automatic Refresh Scheduling

**User Story:** As a developer, I want the refresh system to operate automatically without manual intervention, so that the simulation accurately reflects real SDRAM behavior.

#### Acceptance Criteria

1. WHEN the simulation starts (tick > 0), THE Refresh_System SHALL automatically begin scheduling refreshes
2. WHEN the simulation is running, THE Refresh_System SHALL not require user interaction to trigger refreshes
3. WHEN the configured refresh timing is reached, THE Refresh_System SHALL automatically initiate refresh
4. WHEN refresh is initiated, THE Refresh_System SHALL use CAS-before-RAS (CBR) signaling
5. WHEN refresh completes, THE Refresh_System SHALL automatically schedule the next refresh
6. WHEN the simulation is paused, THE Refresh_System SHALL maintain refresh timing state
7. WHEN the simulation is reset, THE Refresh_System SHALL reset refresh counters and timers

### Requirement 7: Remove Manual Refresh Controls

**User Story:** As a student, I want the refresh system to be fully automated, so that I don't have to manually manage refresh operations.

#### Acceptance Criteria

1. WHEN the left panel is displayed, THE Left_Panel SHALL not show refresh mode selector
2. WHEN the left panel is displayed, THE Left_Panel SHALL not show refresh status display
3. WHEN the left panel is displayed, THE Left_Panel SHALL not show hidden refresh info section
4. WHEN the left panel is displayed, THE Left_Panel SHALL not show hidden refresh progress
5. WHEN the left panel is displayed, THE Left_Panel SHALL not show manual refresh trigger button
6. WHEN the left panel is displayed, THE Left_Panel SHALL not show any refresh control components
7. WHEN the refresh control section is removed, THE Left_Panel SHALL maintain proper layout and spacing

### Requirement 8: Burst Read Operation with Dynamic Row Boundary Constraints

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

### Requirement 9: Remove FSM Manual Control

**User Story:** As a developer, I want the FSM to operate automatically, so that state transitions are driven by timing and refresh requirements rather than manual control.

#### Acceptance Criteria

1. WHEN the left panel is displayed, THE Left_Panel SHALL not show FSM state selector
2. WHEN the left panel is displayed, THE Left_Panel SHALL not show manual FSM transition controls
3. WHEN FSM manual controls are removed, THE FSM SHALL transition states automatically based on operations and refresh timing
4. WHEN an operation is initiated, THE FSM SHALL automatically transition through required states
5. WHEN refresh is due, THE FSM SHALL automatically transition to REFRESH or HIDDEN_REFRESH state
6. WHEN operations complete, THE FSM SHALL automatically return to IDLE state

### Requirement 10: Refresh Status Display

**User Story:** As a student, I want to see the current refresh status, so that I can understand when and why refresh operations are occurring.

#### Acceptance Criteria

1. WHEN refresh is not active, THE Status_Display SHALL show "Refresh: Idle"
2. WHEN burst refresh is in progress, THE Status_Display SHALL show "Refresh: Burst ({rows_done}/{total_rows})"
3. WHEN distributed refresh is active, THE Status_Display SHALL show "Refresh: Row {current_row}"
4. WHEN refresh is blocking operations, THE Status_Display SHALL show "Refresh: Blocking Operations"
5. WHEN the next refresh is scheduled, THE Status_Display SHALL show "Next Refresh: T+{ticks}"
6. WHEN refresh method is burst, THE Status_Display SHALL show "Method: Burst"
7. WHEN refresh method is distributed, THE Status_Display SHALL show "Method: Distributed"

### Requirement 11: Timing Validation Based on Physical Constraints and Slack Calculation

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
14. WHEN timing is valid, THE Dialog SHALL display educational note: "Delaying refresh by one operation (≈50ns) is only 0.3% of 15.6µs interval"

### Requirement 12: Default Refresh Configuration

**User Story:** As a student, I want sensible default refresh settings, so that I can start learning without needing to understand all timing parameters immediately.

#### Acceptance Criteria

1. WHEN the system initializes, THE Refresh_System SHALL default to "Distributed" method
2. WHEN the system initializes, THE Refresh_System SHALL calculate default interval as: 64ms / 16 rows = 4ms per row
3. WHEN the system initializes, THE Refresh_System SHALL set retention time to 64ms (standard DRAM)
4. WHEN the system initializes, THE Refresh_System SHALL set tRFC to 60ns (standard timing)
5. WHEN the user opens the config dialog for the first time, THE Dialog SHALL display these default values
6. WHEN the user resets the simulation, THE Refresh_System SHALL maintain the configured settings (not reset to defaults)

### Requirement 13: Bank-Aware Refresh

**User Story:** As a student, I want to understand how refresh interacts with multiple banks, so that I can learn about bank management in SDRAM.

#### Acceptance Criteria

1. WHEN refresh is initiated, THE Refresh_System SHALL check if all banks are idle
2. WHEN any bank is active during refresh initiation, THE Refresh_System SHALL issue PRECHARGE_ALL command
3. WHEN PRECHARGE_ALL is issued, THE Refresh_System SHALL wait for tRP (precharge time)
4. WHEN all banks are precharged, THE Refresh_System SHALL proceed with refresh operation
5. WHEN refresh completes, THE Refresh_System SHALL allow banks to be activated again
6. WHEN distributed refresh is active, THE Refresh_System SHALL minimize bank precharge overhead by timing refreshes during idle periods

### Requirement 14: Visual Feedback During Refresh

**User Story:** As a student, I want clear visual feedback during refresh operations, so that I can observe what is happening in the memory system.

#### Acceptance Criteria

1. WHEN refresh is in progress, THE Memory_Block SHALL display "REFRESHING" badge
2. WHEN burst refresh is active, THE Memory_Block SHALL show progress bar indicating rows refreshed
3. WHEN distributed refresh is active, THE Memory_Block SHALL highlight the current row being refreshed
4. WHEN refresh is blocking operations, THE CPU_Block SHALL display "STALLED" indicator
5. WHEN refresh completes, THE Memory_Block SHALL clear refresh indicators
6. WHEN the debugger view is active, THE Debugger SHALL show refresh lifecycle steps

### Requirement 15: Refresh Delay Logging for Educational Purposes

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

### Requirement 16: Refresh Deadline Monitoring

**User Story:** As a developer, I want the system to detect and log if a refresh deadline is ever missed, so that I can identify bugs in the refresh priority system.

#### Acceptance Criteria

1. WHEN refresh executes, THE Refresh_System SHALL check if current tick > next refresh tick
2. WHEN refresh deadline is missed, THE Refresh_System SHALL log a critical error to console
3. WHEN refresh deadline is missed, THE Error_Log SHALL include current tick and expected refresh tick
4. WHEN refresh deadline is missed, THE System SHALL still execute the refresh (data recovery attempt)
5. WHEN the system is functioning correctly, THE Refresh_System SHALL never miss a deadline (this error should never occur)

### Requirement 17: CPU Burst Read Registers with Data Bus Animation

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

### Requirement 18: Configuration Persistence

**User Story:** As a student, I want my refresh configuration to persist during the session, so that I don't have to reconfigure it every time I reset the simulation.

#### Acceptance Criteria

1. WHEN the user saves refresh configuration, THE System SHALL store settings in simulation state
2. WHEN the simulation is reset (tick returns to 0), THE System SHALL maintain refresh configuration
3. WHEN the user changes refresh settings, THE System SHALL apply them to the next simulation run
4. WHEN the page is refreshed, THE System SHALL reset to default configuration (no localStorage persistence)
5. WHEN the configuration dialog opens, THE Dialog SHALL display the current active configuration
