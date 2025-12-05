# Requirements Document: Memory Size Refactoring

## Introduction

This specification defines the refactoring of the SDRAM simulator's memory architecture to align the visual representation with the actual memory storage. The current implementation has a mismatch where the visual display shows 16×16 cells but the system claims to support 4096 rows and 1024 columns, leading to address aliasing and confusion. This refactoring will create a consistent 4 banks × 16 rows × 16 columns architecture (1 KB total memory) where the visual display represents the complete, actual memory array. This is a proportionally scaled-down version of real SDRAM that maintains the same architectural principles while using standard memory sizes (1 KB with 16-bit addressing).

## Glossary

- **Memory Matrix**: The 3D data structure storing all memory cells (bank → row → column)
- **Memory Cell**: A single storage unit containing an 8-bit value and charged state
- **Bank**: One of four independent memory arrays that can be accessed in parallel
- **Row**: A horizontal line of memory cells (0-15)
- **Column**: A vertical line of memory cells (0-15)
- **Address Decomposition**: The process of extracting bank, row, and column from a linear address
- **Display Size**: The number of rows and columns shown in the visual memory array (16×16)
- **Address Aliasing**: When multiple logical addresses incorrectly map to the same physical cell
- **Row Decoder**: Component that selects which row to activate based on row address
- **Column Decoder**: Component that selects which column to access based on column address
- **Sense Amplifiers**: Components that detect and amplify the charge state of memory cells
- **Refresh Counter**: Counter tracking which row needs to be refreshed next
- **Linear Address**: A 32-bit address value before decomposition
- **Decomposed Address**: An address split into bank, row, and column components

## Requirements

### Requirement 1: Memory Architecture Consistency

**User Story:** As a student learning SDRAM concepts, I want the visual memory array to accurately represent the actual memory storage, so that I can understand the true relationship between addresses and memory locations.

#### Acceptance Criteria

1. WHEN the system initializes, THE Memory_Matrix SHALL contain exactly 4 banks
2. WHEN the system initializes, THE Memory_Matrix SHALL contain exactly 16 rows per bank
3. WHEN the system initializes, THE Memory_Matrix SHALL contain exactly 16 columns per row
4. WHEN the system initializes, THE Memory_Matrix SHALL contain exactly 1,024 total memory cells (4 × 16 × 16)
5. WHEN a user selects any valid address, THE Memory_Matrix SHALL map that address to exactly one unique physical cell without aliasing

### Requirement 2: Address Space Definition

**User Story:** As a student, I want to select addresses that correspond to real memory locations, so that my read and write operations behave predictably.

#### Acceptance Criteria

1. WHEN a user selects a bank, THE Address_Selection_UI SHALL accept values from 0 to 3 inclusive
2. WHEN a user selects a row, THE Address_Selection_UI SHALL accept values from 0 to 15 inclusive
3. WHEN a user selects a column, THE Address_Selection_UI SHALL accept values from 0 to 15 inclusive
4. WHEN the system uses a linear address, THE Address_Bus SHALL be 16 bits wide (standard for 1 KB memory) with only bits 9-0 significant for addressing 1,024 locations
5. WHEN the system decomposes a linear address, THE Address_Decomposition_Function SHALL extract bank from bits 9-8 (2 bits, values 0-3)
6. WHEN the system decomposes a linear address, THE Address_Decomposition_Function SHALL extract row from bits 7-4 (4 bits, values 0-15)
7. WHEN the system decomposes a linear address, THE Address_Decomposition_Function SHALL extract column from bits 3-0 (4 bits, values 0-15)
8. WHEN the system decomposes a linear address, THE Address_Decomposition_Function SHALL ignore bits 15-10 (upper 6 bits)
9. WHEN a user attempts to select row 16 or higher, THE Address_Selection_UI SHALL prevent the selection
10. WHEN a user attempts to enter an address greater than 0x03FF (1023 decimal), THE Address_Input_UI SHALL mask the upper bits to zero

### Requirement 3: Memory Storage Structure

**User Story:** As a developer, I want the memory matrix to be organized as a 3D array with proper bank isolation, so that bank operations are independent and realistic.

#### Acceptance Criteria

1. WHEN the system stores memory data, THE Memory_Matrix SHALL use a 3-dimensional array structure indexed by [bank][row][column]
2. WHEN a memory cell is accessed, THE Memory_Access_Function SHALL use direct indexing without modulo operations
3. WHEN a write operation targets bank 0, THE Memory_Matrix SHALL not affect cells in banks 1, 2, or 3
4. WHEN a memory cell is created, THE Memory_Cell SHALL store bank number, row number, column number, 8-bit value (0-255), and charged state (boolean)
5. WHEN the system initializes memory, THE Initialization_Function SHALL create all 1,024 cells with random initial 8-bit values
6. WHEN a memory cell stores data, THE Memory_Cell SHALL hold exactly 8 bits (1 byte) of data with values from 0x00 to 0xFF

### Requirement 4: Visual Display Accuracy

**User Story:** As a student, I want the visual memory array to show all memory cells without scrolling or paging, so that I can see the complete memory state at once.

#### Acceptance Criteria

1. WHEN the memory array is displayed, THE Memory_Array_Component SHALL render exactly 16 rows
2. WHEN the memory array is displayed, THE Memory_Array_Component SHALL render exactly 16 columns
3. WHEN the memory array is displayed, THE Memory_Array_Component SHALL show cells from the currently selected bank
4. WHEN a user selects row 5 column 10, THE Memory_Array_Component SHALL highlight the cell at visual position [5][10]
5. WHEN the memory array is displayed, THE Memory_Array_Component SHALL not use slice operations to limit displayed cells

### Requirement 5: Memory Access Operations

**User Story:** As a student, I want read and write operations to access the correct memory cells based on the selected address, so that I can observe accurate SDRAM behavior.

#### Acceptance Criteria

1. WHEN a read operation is initiated with address (bank=1, row=5, col=10), THE Read_Function SHALL return the value from memoryMatrix[1][5][10]
2. WHEN a write operation stores value 0xAA at address (bank=2, row=8, col=3), THE Write_Function SHALL update memoryMatrix[2][8][3].value to 0xAA
3. WHEN a write operation completes, THE Write_Function SHALL set the charged state to true for the target cell
4. WHEN a burst read operation increments the column address beyond 15, THE Burst_Read_Function SHALL wrap to column 0
5. WHEN a memory access function receives an invalid address, THE Memory_Access_Function SHALL return 0 or handle gracefully without crashing

### Requirement 6: Row and Column Decoder Behavior

**User Story:** As a student, I want the row and column decoders to accurately indicate which memory locations are being accessed, so that I can understand the decoding process.

#### Acceptance Criteria

1. WHEN row 7 is activated, THE Row_Decoder_Component SHALL highlight word line corresponding to row 7 without modulo operations
2. WHEN column 12 is accessed, THE Column_Decoder_Component SHALL highlight the indicator for column 12
3. WHEN the active row changes from 5 to 10, THE Row_Decoder_Component SHALL update the highlighted word line from 5 to 10
4. WHEN a refresh operation targets row 3, THE Row_Decoder_Component SHALL indicate row 3 is being refreshed
5. WHEN no row is active, THE Row_Decoder_Component SHALL show all word lines in inactive state

### Requirement 7: Refresh Logic Consistency

**User Story:** As a student, I want the refresh mechanism to cycle through all 16 rows in each bank, so that I can observe realistic refresh behavior.

#### Acceptance Criteria

1. WHEN a refresh cycle begins, THE Refresh_Counter SHALL start at 0
2. WHEN a refresh cycle increments, THE Refresh_Counter SHALL advance from 0 to 15 sequentially
3. WHEN the refresh counter reaches 15, THE Refresh_Counter SHALL wrap to 0 on the next increment
4. WHEN a hidden refresh operation executes, THE Refresh_Function SHALL recharge all cells in the current row of the active bank
5. WHEN a refresh operation completes, THE Refresh_Function SHALL increment the refresh counter modulo 16

### Requirement 8: Bank State Management

**User Story:** As a student, I want each bank to maintain independent state, so that I can observe bank interleaving and parallel operations.

#### Acceptance Criteria

1. WHEN bank 0 has row 5 active, THE Bank_State_Array SHALL record activeRow=5 for bank 0
2. WHEN bank 1 is precharged, THE Bank_State_Array SHALL record activeRow=null for bank 1
3. WHEN a read operation activates row 8 in bank 2, THE Bank_State_Array SHALL not affect the state of banks 0, 1, or 3
4. WHEN all banks are precharged, THE Bank_State_Array SHALL show activeRow=null for all four banks
5. WHEN a refresh operation begins, THE Refresh_Logic SHALL verify all banks are precharged before proceeding

### Requirement 9: Address Display Formatting

**User Story:** As a student, I want address displays to show the correct bank, row, and column values, so that I can verify which memory location is being accessed.

#### Acceptance Criteria

1. WHEN the CPU block displays an address, THE Address_Format_Function SHALL show format "B{bank}:R{row}:C{col}"
2. WHEN address 0x0153 (binary: 01 0101 0011) is displayed, THE Address_Format_Function SHALL show "B1:R5:C3"
3. WHEN the controller block shows the address path, THE Address_Display SHALL indicate bank uses bits 9-8, row uses bits 7-4, column uses bits 3-0
4. WHEN the memory array component displays its title, THE Title_Text SHALL show "Bank {N}, 16×16 Array" where N is the active bank
5. WHEN the row decoder displays a row number, THE Row_Label SHALL show values from 0 to 15 without modulo operations
6. WHEN the system displays a linear address, THE Address_Display SHALL show values from 0x000 to 0x3FF (0 to 1023 decimal)

### Requirement 10: Configuration Constants Update

**User Story:** As a developer, I want all configuration constants to reflect the new memory size, so that the system is internally consistent.

#### Acceptance Criteria

1. WHEN the system defines memory configuration, THE MEMORY_CONFIG SHALL set MAX_BANKS to 4
2. WHEN the system defines memory configuration, THE MEMORY_CONFIG SHALL set MAX_ROWS to 15
3. WHEN the system defines memory configuration, THE MEMORY_CONFIG SHALL set MAX_COLUMNS to 15
4. WHEN the system defines memory configuration, THE MEMORY_CONFIG SHALL set MAX_DATA_VALUE to 255 (0xFF hexadecimal, representing 8-bit data range)
5. WHEN the system defines memory configuration, THE MEMORY_CONFIG SHALL set TOTAL_MEMORY_SIZE to 1024 bytes (1 KB)
6. WHEN the system defines display configuration, THE DISPLAY_SIZE SHALL remain 16
7. WHEN the system defines address bit shifts, THE ADDRESS_SHIFTS SHALL define BANK=8, ROW=4, COLUMN=0
8. WHEN the system defines address bus width, THE ADDRESS_BUS_WIDTH SHALL be 16 bits (standard for 1 KB memory) with 10 significant bits

### Requirement 11: Backward Compatibility

**User Story:** As a user with existing simulation state, I want the system to handle the transition gracefully, so that I don't lose my work.

#### Acceptance Criteria

1. WHEN the system detects old memory matrix format (2D array), THE Migration_Function SHALL convert it to the new 3D format
2. WHEN the system resets, THE Reset_Function SHALL create a new memory matrix with the correct 4×16×16 structure
3. WHEN the system loads, THE Initialization_Function SHALL validate the memory matrix structure before use
4. WHEN address presets are used, THE Quick_Address_Function SHALL generate addresses within the valid range (0-1023)
5. WHEN the system encounters an invalid memory structure, THE Error_Handler SHALL log a warning and reinitialize memory

### Requirement 12: Performance Optimization

**User Story:** As a user, I want the simulator to remain responsive after the refactoring, so that my learning experience is not degraded.

#### Acceptance Criteria

1. WHEN the system initializes memory, THE Initialization_Function SHALL complete within 10 milliseconds
2. WHEN a read operation executes, THE Read_Function SHALL complete within 1 millisecond
3. WHEN a write operation executes, THE Write_Function SHALL complete within 1 millisecond
4. WHEN the visual display updates, THE Render_Function SHALL maintain 60 FPS performance
5. WHEN the memory matrix is updated, THE State_Update_Function SHALL use efficient immutable update patterns
