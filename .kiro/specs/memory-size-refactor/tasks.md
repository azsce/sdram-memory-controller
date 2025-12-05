# Implementation Plan: Memory Size Refactoring

## Overview

This implementation plan breaks down the memory size refactoring into discrete, manageable tasks. Each task builds incrementally on previous work, ensuring the system remains functional throughout the refactoring process.

## Task List

- [x] 1. Update core type definitions and constants
  - Update `MemoryCell` interface to include bank field
  - Update `DecomposedAddress` interface with new bit ranges
  - Update `SimulationState` to use 3D memory matrix
  - Create new memory configuration constants file
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.5, 2.6, 2.7, 3.1, 3.4, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

- [x] 2. Implement new memory initialization and address decomposition
  - [x] 2.1 Create `createInitialMemoryMatrix()` function for 3D array (4×16×16)
    - Generate 1,024 cells with random 8-bit values
    - Structure as `[bank][row][column]`
    - Include bank field in each cell
    - Optimize for < 10ms initialization time
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.5, 3.6, 12.1_
  
  - [x] 2.2 Update `decomposeAddress()` function with new bit layout
    - Extract bank from bits 9-8 (2 bits)
    - Extract row from bits 7-4 (4 bits)
    - Extract column from bits 3-0 (4 bits)
    - Mask address to 10 significant bits
    - _Requirements: 1.5, 2.4, 2.5, 2.6, 2.7, 2.8, 2.10_
  
  - [x] 2.3 Update initial state to use new memory matrix structure
    - Call updated `createInitialMemoryMatrix()`
    - Ensure state initializes correctly
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 3. Update memory access functions
  - [x] 3.1 Update `readMemoryData()` function
    - Add bank parameter to indexing
    - Use direct indexing: `memoryMatrix[bank][row][col]`
    - Remove modulo operations
    - Add address validation
    - Handle null/invalid addresses gracefully
    - _Requirements: 3.2, 5.1, 5.5, 12.2_
  
  - [x] 3.2 Update `updateMemoryCell()` function
    - Add bank parameter
    - Use 3D array indexing
    - Validate bank, row, column ranges
    - Ensure 8-bit value masking
    - Set charged state to true on write
    - _Requirements: 3.2, 3.3, 5.2, 5.3, 12.3_
  
  - [x] 3.3 Update burst read logic
    - Wrap column address at 16 using bitwise AND
    - Maintain bank and row during burst
    - _Requirements: 5.4_

- [x] 4. Update refresh logic
  - [x] 4.1 Update `processHiddenRefreshCycle()` function
    - Wrap refresh counter at 16 (use `& 0xF`)
    - Access correct bank's memory
    - Recharge all cells in target row
    - Update refresh counter modulo 16
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [x] 4.2 Update refresh state handlers
    - Ensure refresh cycles through 0-15
    - Update `totalRowsToRefresh` if needed
    - _Requirements: 7.1, 7.2, 7.3_

- [x] 5. Update state handlers for read/write operations
  - [x] 5.1 Update read state handler
    - Pass bank to `readMemoryData()`
    - Ensure correct cell is accessed
    - _Requirements: 5.1, 8.3_
  
  - [x] 5.2 Update write state handler
    - Pass bank to `updateMemoryCell()`
    - Ensure bank isolation
    - _Requirements: 5.2, 5.3, 8.3_
  
  - [x] 5.3 Verify bank state management
    - Ensure each bank tracks activeRow independently
    - Verify bank operations don't affect other banks
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 6. Update memory block visual components
  - [x] 6.1 Update `MemoryArray` component
    - Add `activeBank` prop
    - Display cells from `memoryMatrix[activeBank]`
    - Remove slice operations (show all 16×16)
    - Update title to show bank number
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 9.4_
  
  - [x] 6.2 Update `MemoryCell` component
    - Remove modulo operations from highlighting logic
    - Use direct row/column comparison
    - _Requirements: 4.4, 6.1, 6.2, 6.3_
  
  - [x] 6.3 Update `RowDecoder` component
    - Remove modulo operations
    - Display rows 0-15 across 8 word lines
    - Use direct row comparison for highlighting
    - _Requirements: 6.1, 6.3, 6.4, 6.5, 9.5_
  
  - [x] 6.4 Update `MemoryBlock` parent component
    - Pass activeBank to child components
    - Ensure correct bank's memory is displayed
    - _Requirements: 4.3_

- [ ] 7. Update left panel UI components
  - [x] 7.1 Update `constants.ts` in left panel
    - Set `MAX_ROWS` to 15
    - Set `MAX_COLUMNS` to 15
    - Set `TOTAL_MEMORY_SIZE` to 1024
    - Update `ADDRESS_SHIFTS` (BANK=8, ROW=4, COLUMN=0)
    - Add `ADDRESS_MASKS` constants
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_
  
  - [x] 7.2 Update `AddressSelectionSection` component
    - Update row slider max to 15
    - Update column slider max to 15
    - Add input validation and clamping
    - Update quick address presets to valid range (0-1023)
    - _Requirements: 2.1, 2.2, 2.3, 2.9, 11.4_
  
  - [x] 7.3 Verify operations section works with new address range
    - Test read/write operations
    - Test random access
    - Test burst read
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 8. Update CPU block components
  - [x] 8.1 Update address formatting utilities
    - Create `formatAddress()` to show "B{bank}:R{row}:C{col}" format
    - Create `formatAddressHex()` to show 10-bit hex address
    - Mask addresses to 10 significant bits
    - _Requirements: 9.1, 9.2, 9.6_
  
  - [x] 8.2 Update `CPUBlock` component
    - Use new address formatting functions
    - Display addresses in decomposed format
    - _Requirements: 9.1, 9.2_

- [x] 9. Update controller block components
  - [x] 9.1 Update `AddressPathSection` component
    - Display correct bit ranges: [9:8] Bank, [7:4] Row, [3:0] Col
    - Update address bus width label to "10-bit"
    - _Requirements: 9.3_
  
  - [x] 9.2 Verify control signals display correctly
    - Ensure controller shows correct state during operations
    - _Requirements: 9.3_

- [x] 10. Verify complete migration to new memory architecture
  - [x] 10.1 Verify all components use 3D memory matrix
    - Check all memory access uses `memoryMatrix[bank][row][col]`
    - Ensure no remaining 2D array access patterns
    - Verify no modulo operations remain for address wrapping
    - _Requirements: 3.1, 3.2_
  
  - [x] 10.2 Verify reset action creates correct structure
    - Ensure reset creates new 4×16×16 matrix
    - Verify all banks are properly initialized
    - Test reset functionality
    - _Requirements: 11.2_
  
  - [x] 10.3 Remove any old 2D array code
    - Search for and remove deprecated 2D array logic
    - Clean up unused migration code
    - Remove old constants (MAX_ROWS=4095, MAX_COLUMNS=1023)
    - _Requirements: 10.2, 10.3_
  
  - [x] 10.4 Verify address range enforcement
    - Ensure UI prevents selection of invalid addresses
    - Verify address decomposition masks to 10 bits
    - Test boundary conditions (max bank, row, column)
    - _Requirements: 2.9, 2.10_

- [x] 11. Performance optimization
  - [x] 11.1 Optimize memory initialization
    - Pre-allocate arrays
    - Generate random values in batch
    - Verify < 10ms initialization time
    - _Requirements: 12.1_
  
  - [x] 11.2 Add React.memo to MemoryCell component
    - Implement custom comparison function
    - Prevent unnecessary re-renders
    - _Requirements: 12.4_
  
  - [x] 11.3 Use bitwise operations throughout
    - Replace modulo with bitwise AND where applicable
    - Optimize address calculations
    - _Requirements: 12.2, 12.3, 12.5_

- [ ] 12. Testing and validation
  - [ ] 12.1 Verify address decomposition
    - Test 0x0000 → Bank 0, Row 0, Col 0
    - Test 0x0153 → Bank 1, Row 5, Col 3
    - Test 0x03FF → Bank 3, Row 15, Col 15
    - Test upper bit masking
    - _Requirements: 1.5, 2.5, 2.6, 2.7, 2.8_
  
  - [ ] 12.2 Verify memory operations
    - Test write to Bank 1, Row 5, Col 3
    - Test read from same address
    - Verify value matches
    - Test bank isolation (write to different banks)
    - _Requirements: 3.3, 5.1, 5.2, 5.3, 8.3_
  
  - [ ] 12.3 Verify visual display
    - Check all 16 rows are displayed
    - Check all 16 columns are displayed
    - Verify correct cell highlighting
    - Test bank switching
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [ ] 12.4 Verify refresh cycles
    - Test refresh counter wraps at 16
    - Verify all rows get refreshed
    - Check charged state updates
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [ ] 12.5 Verify UI controls
    - Test row slider (0-15 range)
    - Test column slider (0-15 range)
    - Test bank selection (0-3)
    - Test quick address presets
    - _Requirements: 2.1, 2.2, 2.3, 2.9, 11.4_
  
  - [ ] 12.6 Performance benchmarks
    - Measure initialization time (< 10ms)
    - Measure read operation time (< 1ms)
    - Measure write operation time (< 1ms)
    - Verify 60 FPS rendering
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

## Notes

- Tasks should be completed in order as they have dependencies
- Each task should be tested before moving to the next
- Use CodeScene diagnostics and linting after each file modification
- Commit after completing each major task (1-11)
- Final testing (task 12) should be comprehensive before considering the refactoring complete
