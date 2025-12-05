📘 DRAM: Burst Modes & Refresh MethodsPart 1: Burst Mode (Burst Reading) 🚀📖 1. The Book Text (Source: Lec 4, Page 3 & 5)"For example, in a given read, the 16 bytes in hexadecimal addresses 000000 through 00000F would be read. This is referred to as a burst read.""Burst Mode: It refers to a device is transmitting data repeatedly without going through all the steps required to transmit each piece of data in a separate transaction. The implication of this principle is that all of the bits in a row are available after a read using that row if only they can be accessed."💡 2. ExplanationImagine you are buying groceries.Without Burst Mode (Asynchronous): You drive to the store, buy one apple, drive home. You drive back to the store, buy one banana, drive home. This is slow because the "drive" (Access Time / Latency) takes the longest.With Burst Mode (SDRAM): You drive to the store once (Row Access). You fill your cart with an apple, a banana, a pear, and a grape (Columns) and bring them all home in one go.In SDRAM, the "Row" is opened once, and then the "Columns" are read out in rapid succession (1, 2, 4, or 8 items) based on the clock tick, without needing to send the Row Address again.📜 3. The History Story: The Need for SpeedIn the late 1990s, processors (CPUs) were getting faster much quicker than memory was. This created the "Memory Wall." The CPU was starving for data.Engineers realized that Address -> Wait -> Data was too slow. They introduced Synchronous DRAM (SDRAM). By adding a clock, the CPU knew exactly when data would be ready. This allowed them to implement Burst Mode. Instead of asking for one byte, the CPU would say, "Give me the next 8 bytes," and the SDRAM would pipeline them out on every clock edge. This is the foundation of the RAM in your computer today (DDR4/DDR5 are just faster versions of this burst concept!).💻 4. Pseudo-Code: SDRAM Burst ReadContext: SDRAM (Synchronous).Scenario: Reading a burst of 4 items.Timing Constants:tRCD: Time from Row Active to Column Command.tCAS: Column Access Strobe Latency (time to get data).# SYSTEM STATES
ENUM State { IDLE, ROW_ACTIVE, READING, PRECHARGING, REFRESHING }

CLASS SDRAM_Controller:
    current_state = IDLE
    active_row = NULL
    
    # Timing delays (represented as clock cycles)
    tRCD = 2 
    tCAS_latency = 3

    FUNCTION perform_burst_read(row_addr, col_start_addr, burst_length):
        PRINT "--- Starting Burst Read Transaction ---"

        # 1. CHECK STATE
        IF current_state == REFRESHING:
            WAIT until refresh_complete()
        
        # 2. ACTIVATE ROW (RAS)
        IF active_row != row_addr:
            IF active_row is NOT NULL:
                send_command(PRECHARGE) # Close old row
                WAIT(tRP)               # Wait for precharge
            
            send_command(RAS_LOW, row_addr)  # Activate new row
            current_state = ROW_ACTIVE
            active_row = row_addr
            WAIT(tRCD) # Wait for row to open (Row to Col Delay)
        
        # 3. SEND COLUMN COMMAND (CAS)
        # We tell the memory: "Start reading at col_start_addr"
        send_command(CAS_LOW, col_start_addr)
        current_state = READING
        
        # 4. DATA TRANSFER LOOP (The "Burst")
        # Wait for data to appear (CAS Latency)
        WAIT(tCAS_latency) 

        counter = 0
        WHILE counter < burst_length:
            # On every clock cycle, data appears automatically!
            data = read_data_bus()
            PRINT "Reading Byte at: " + (col_start_addr + counter)
            
            counter = counter + 1
            WAIT(1_clock_cycle) 
            
        PRINT "Burst Complete."
        # Note: Row stays active (Open Page policy) for potential future bursts
Part 2: Memory Refresh ⚡📖 1. The Book Text (Source: Lec 3, Page 18)"Refresh Is the process of periodically reading information from an area of computer memory and immediately rewriting it to the same area without modification.""The refreshment process is conducted automatically. While a refresh cycle is occurring, the memory is not available for normal READ & WRITE operations."💡 2. ExplanationDRAM stores a bit (1 or 0) using a tiny Capacitor.Logic 1: Capacitor is full of electrons 🔋.Logic 0: Capacitor is empty 🪫.The Problem: Capacitors leak! Over time (milliseconds), the electrons drain away. If you don't check them and top them up, a "1" will leak down and become a "0".The Solution: The Refresh Cycle. The memory controller pauses everything, reads the row (which automatically recharges the capacitors in that row), and then closes it.🖼️ 3. Diagram: The Leaky Bucket      [ Water Source ]  <-- (Writing a '1')
            |
        [ Bucket ]      <-- (The Capacitor)
         |      |
Leak --> :      : <-- Tiny hole (Transistor leakage)
         :      :
         '......'
            |
      (Time passes...)
            |
        [ Empty ]       <-- Data Lost! (Logic Error)
Refresh is like a person coming by every few minutes to pour water back into the bucket if it was supposed to be full.Part 3: Refresh Triggering Methods 🕹️There are specific ways to tell the chip "Do a refresh now!"📖 1. The Book Text (Source: Lec 3, Page 22-23)RAS-only refresh: "A row address is placed on the address lines and RAS is changed to 0... the refresh addresses must be applied from outside."CAS-before-RAS refresh: "The CAS is changed from 1 to 0 followed by a change from 1 to 0 on RAS... the memory will use its internal refresh counter."Hidden refresh: "Following a normal read or write, CAS is left at 0 and RAS is cycled... the refresh is hidden."💻 2. Pseudo-Code: Triggering LogicA. RAS-Only Refresh (The "Manual" Way)Concept: The Controller (CPU side) keeps track of which row needs refreshing.FUNCTION trigger_RAS_only_refresh(row_to_refresh):
    # 1. Set Address Bus
    address_bus = row_to_refresh
    
    # 2. Assert RAS (Row Address Strobe) ONLY
    SET_SIGNAL(RAS, LOW)
    SET_SIGNAL(CAS, HIGH) # Crucial: CAS stays High
    
    # 3. Wait for internal rewrite
    WAIT(tRAS) 
    
    # 4. De-assert
    SET_SIGNAL(RAS, HIGH)
    
    PRINT "Row " + row_to_refresh + " Refreshed."
B. CAS-before-RAS (CBR) (The "Automatic" Way)Concept: The Controller just signals "Refresh!", and the DRAM chip uses its own internal counter to pick the row.FUNCTION trigger_CAS_before_RAS():
    # 1. The "Secret Handshake" (CAS goes low BEFORE RAS)
    SET_SIGNAL(CAS, LOW)
    WAIT(small_delay)
    SET_SIGNAL(RAS, LOW)
    
    # At this moment, the DRAM chip ignores the external address bus.
    # It increments its own internal counter (e.g., Row 55 -> Row 56).
    
    # 2. Wait for operation
    WAIT(tRef_cycle)
    
    # 3. Reset
    SET_SIGNAL(RAS, HIGH)
    SET_SIGNAL(CAS, HIGH)
    
    PRINT "Internal Row Refreshed via CBR."
Part 4: Refresh Scheduling Methods 📅How do we fit these refresh cycles into normal work?📖 1. The Book Text (Source: Lec 3, Page 24)Distributed Refresh: "Refreshes may be performed at evenly spaced points in the refresh time."Burst Refresh: "All refreshes may be performed one after the other."💻 2. Pseudo-Code: Scheduling LogicA. Burst Refresh (The "Stop Everything" Method)Logic: Wait until the absolute deadline (e.g., 64ms), then refresh every single row back-to-back.Pros: High efficiency during the work period.Cons: The computer freezes for a long time during the refresh burst.# Constants
TOTAL_ROWS = 4096
REFRESH_INTERVAL_LIMIT = 64_ms # Max time before data is lost

FUNCTION scheduler_burst_refresh():
    timer = 0
    
    WHILE True:
        # --- NORMAL OPERATION PHASE ---
        IF timer < REFRESH_INTERVAL_LIMIT:
             perform_cpu_read_write_requests()
             timer = timer + time_elapsed
             
        # --- BURST REFRESH PHASE ---
        ELSE:
             PRINT "⚠️ STOPPING ALL CPU WORK"
             current_state = REFRESHING
             
             # Refresh ALL rows at once
             FOR i from 0 to TOTAL_ROWS - 1:
                 trigger_CAS_before_RAS() 
                 # Note: This takes 4096 * 60ns = ~0.25ms
                 
             timer = 0 # Reset timer
             current_state = IDLE
             PRINT "✅ RESUMING CPU WORK"
B. Distributed Refresh (The "Spread Out" Method)Logic: If we have 4096 rows and 64ms, we need to refresh one row every 15.6µs.Pros: No long pauses. The system feels smoother.# Constants
TOTAL_ROWS = 4096
MAX_RETENTION = 64_ms
# 64ms / 4096 rows = 15.6 microseconds per row
DISTRIBUTED_INTERVAL = 15.6_us 

FUNCTION scheduler_distributed_refresh():
    last_refresh_time = get_current_time()
    
    WHILE True:
        current_time = get_current_time()
        
        # Check if it is time for ONE little refresh
        IF (current_time - last_refresh_time) >= DISTRIBUTED_INTERVAL:
            
            # 1. Pause current Read/Write
            halt_memory_access()
            current_state = REFRESHING
            
            # 2. Refresh ONE row (Internal counter handles which one)
            trigger_CAS_before_RAS()
            
            # 3. Resume
            current_state = IDLE
            resume_memory_access()
            
            last_refresh_time = current_time
            
        ELSE:
            # Do normal CPU work
            perform_cpu_read_write_requests()
📊 Summary of Refresh Timing (from Lec 3, Page 25)MethodNormal WorkInterruptionBurstWork for 63.75msPause for 0.25ms (Long!)DistributedWork for 15.6µsPause for 60ns (Tiny!)Most modern systems use Distributed Refresh to avoid locking up the processor.


---

🏦 SDRAM Banks & InterleavingPart 1: What are Banks?📖 1. The Book Text (Source: Lec 4, Page 8, 20, 21, 22)"SDRAM also takes advantage of the row value availability and divides memory into distinct banks, permitting overlapped accesses (Interleaving Memory).""This can be partially offset by breaking up the memory into multiple banks, where each bank performs the row read independently... When the column reads from the currently active row are complete, data can potentially be available immediately from other banks.""Interleaved memory is designed to compensate for the relatively slow speed of dynamic random-access memory (DRAM) by spreading memory addresses evenly across memory banks."💡 2. ExplanationThink of a standard DRAM as a single Notebook. To read Page 5, you have to open the notebook, find page 5, read it, and then close it before you can read Page 10.SDRAM with Banks is like having 4 Notebooks (Bank 0, Bank 1, Bank 2, Bank 3) open on your desk at the same time.Without Banks: Open Book -> Read -> Close Book -> Open Book -> Read.With Banks: While you are reading from Notebook 0, your left hand can be opening Notebook 1. By the time you finish reading Notebook 0, Notebook 1 is already open and waiting!This technique is called Hiding the Latency. You "hide" the slow opening time of one bank behind the active reading time of another.📜 3. The "Interleaving" StoryImagine a librarian (the CPU) handling requests.Request 1: "I need data from Address 0." (Stored in Bank 0)Request 2: "I need data from Address 1." (Stored in Bank 1)Request 3: "I need data from Address 2." (Stored in Bank 2)Because the addresses are Interleaved (spread out), the librarian doesn't have to wait for Bank 0 to close before getting data from Bank 1. They can prepare Bank 1 while Bank 0 is busy.Part 2: Does Refreshing Change with Banks? 🤔Yes, it adds a constraints.While reading/writing is independent (Bank A can be active while Bank B is idle), Standard Auto-Refresh (CBR) is usually a Global Event.The "All-Idle" Rule: Before you can issue a standard Auto Refresh command (CAS-before-RAS), ALL banks must be closed (Precharged). You cannot refresh if any bank is still open doing work.The "Global Freeze": When the refresh starts, all banks are unavailable. The internal counter usually refreshes the specific row across all banks (or sequentially handles them depending on the chip), but to your controller, the entire chip is "Busy."Therefore, your code must change:Before: Just check if current_state == IDLE.Now: You must check if ALL banks are IDLE. If Bank 0 is IDLE but Bank 1 is ACTIVE, you cannot refresh yet. You must force-close (Precharge) Bank 1 first.Part 3: Bank-Aware Pseudo-Code 💻Here is the updated logic. It introduces an array to track the state of every bank and ensures the "All-Idle" rule is met before refreshing.📝 Key Changes:bank_states[]: An array tracking each bank.Precharge_All: A requirement before refreshing.perform_bank_read: Now checks specific banks.# SYSTEM CONSTANTS
NUM_BANKS = 4
rows_per_bank = 4096

# STATES
ENUM State { IDLE, ROW_ACTIVE, READING, REFRESHING }

CLASS Bank_Aware_Controller:
    # Track global chip state and individual bank states
    is_refreshing_global = FALSE
    
    # Array to track each bank: [IDLE, IDLE, ROW_ACTIVE, IDLE]
    bank_states = [IDLE, IDLE, IDLE, IDLE] 
    
    # Track which row is open in which bank
    open_rows = [NULL, NULL, NULL, NULL]

    # --- 1. HANDLING READS (INTERLEAVED) ---
    FUNCTION read_data(target_bank, row_addr, col_addr):
        
        # A. Check Global Blockers
        IF is_refreshing_global:
            WAIT until refresh_complete()

        # B. Check Specific Bank Logic
        current_bank_state = bank_states[target_bank]
        
        # Case 1: Bank is IDLE -> Open the row
        IF current_bank_state == IDLE:
            send_command(ACTIVATE, target_bank, row_addr)
            bank_states[target_bank] = ROW_ACTIVE
            open_rows[target_bank] = row_addr
            WAIT(tRCD) # Row-Column Delay
            
        # Case 2: Bank has WRONG row open -> Close it first
        ELSE IF open_rows[target_bank] != row_addr:
            send_command(PRECHARGE, target_bank)
            WAIT(tRP)  # Row Precharge delay
            
            send_command(ACTIVATE, target_bank, row_addr)
            bank_states[target_bank] = ROW_ACTIVE
            open_rows[target_bank] = row_addr
            WAIT(tRCD)
            
        # Case 3: Bank has CORRECT row open -> Do nothing (Hit!)
        # (This is the fastest case!)

        # C. Perform the Read
        send_command(READ, target_bank, col_addr)
        # Note: While this happens, we can immediately call read_data()
        # for a DIFFERENT bank because their states are separate!


    # --- 2. HANDLING REFRESH (THE ALL-IDLE RULE) ---
    FUNCTION check_and_perform_refresh():
        
        # A. Are ANY banks active?
        busy_banks_exist = FALSE
        FOR i from 0 to NUM_BANKS - 1:
            IF bank_states[i] != IDLE:
                busy_banks_exist = TRUE
        
        # B. If busy, we MUST Precharge All (Close everything)
        IF busy_banks_exist:
            PRINT "⚠️ Preparing for Refresh: Closing all Banks..."
            send_command(PRECHARGE_ALL) 
            WAIT(tRP)
            
            # Update local states
            FOR i from 0 to NUM_BANKS - 1:
                bank_states[i] = IDLE
                open_rows[i] = NULL
        
        # C. Now safe to Refresh
        PRINT "🔄 Starting Auto-Refresh Cycle..."
        is_refreshing_global = TRUE
        
        send_command(AUTO_REFRESH) # CAS-before-RAS
        WAIT(tRFC)                 # Refresh Cycle Time (Longer delay)
        
        is_refreshing_global = FALSE
        PRINT "✅ Refresh Complete. Chip ready."

Summary of DifferencesFeatureSimple ControllerBank-Aware ControllerTrackingSingle current_state variableArray bank_states[4]ReadingMust wait for current Read to finishCan prepare Bank 1 while Bank 0 readsRefreshingJust wait for idleMust force-close (Precharge) all distinct banks first