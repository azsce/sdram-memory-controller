🕹️ DRAM Controller Refresh Logic: 6 Implementations1. RAS-Only Refresh 🛠️The "Manual" Mode.Requirement: The Controller must supply the Row Address on the address bus.Mechanism: RAS goes Low while CAS is High.A. RAS-Only + Burst Refresh 💥Concept: Wait 64ms. Then, manually address every single row (0 to 4095) back-to-back.CLASS RAS_Only_Burst_Controller:
    # Constants
    TOTAL_ROWS = 4096
    REFRESH_INTERVAL = 64_ms  # The "Deadline"
    
    timer = 0
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        # 1. Check Deadline
        IF timer >= REFRESH_INTERVAL:
            
            # 2. Enter Refresh Mode (Stop all CPU R/W)
            PRINT "🛑 BURST REFRESH START"
            
            # 3. Loop through EVERY row manually
            FOR row_addr FROM 0 TO TOTAL_ROWS - 1:
                
                # A. Precharge (Prepare the bank)
                SET_SIGNAL(RAS, HIGH)
                SET_SIGNAL(CAS, HIGH)
                WAIT(tRP) 
                
                # B. Provide the Address (CRITICAL STEP)
                SET_ADDRESS_BUS(row_addr) 
                
                # C. Trigger: RAS Low, CAS High
                SET_SIGNAL(RAS, LOW)
                SET_SIGNAL(CAS, HIGH)
                
                # D. Wait for refresh to happen in the row
                WAIT(tRAS)
                
                # E. Close the row (Precharge for next loop)
                SET_SIGNAL(RAS, HIGH)
                
            # 4. Reset
            timer = 0
            PRINT "✅ BURST REFRESH DONE"
B. RAS-Only + Distributed Refresh 📅Concept: Every 15.6µs, manually refresh just ONE row. Keep track of which one using a variable current_refresh_row.CLASS RAS_Only_Distributed_Controller:
    # Constants
    TOTAL_ROWS = 4096
    REFRESH_INTERVAL = 15.6_us  # 64ms / 4096
    
    timer = 0
    current_refresh_row = 0  # We must remember this!
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        # 1. Check Short Interval
        IF timer >= REFRESH_INTERVAL:
            
            # 2. Precharge (Close active banks if any)
            SET_SIGNAL(RAS, HIGH)
            WAIT(tRP)
            
            # 3. Provide Address for THIS specific row
            SET_ADDRESS_BUS(current_refresh_row)
            
            # 4. Trigger: RAS Low, CAS High
            SET_SIGNAL(RAS, LOW)
            SET_SIGNAL(CAS, HIGH)
            WAIT(tRAS)
            
            # 5. Restore Signals
            SET_SIGNAL(RAS, HIGH)
            
            # 6. Increment Counter (Wrap around if at end)
            current_refresh_row = current_refresh_row + 1
            IF current_refresh_row == TOTAL_ROWS:
                current_refresh_row = 0
                
            timer = 0
2. CAS-before-RAS (CBR) Refresh 🤖The "Automatic" Mode.Requirement: No address needed. The chip uses its internal counter.Mechanism: CAS goes Low before RAS goes Low.C. CBR + Burst Refresh 💥Concept: Wait 64ms. Then send the "CBR Handshake" 4096 times. The chip increments its own counter each time.CLASS CBR_Burst_Controller:
    TOTAL_ROWS = 4096
    REFRESH_INTERVAL = 64_ms
    
    timer = 0
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        IF timer >= REFRESH_INTERVAL:
            PRINT "🛑 BURST REFRESH START"
            
            # Loop 4096 times
            FOR i FROM 0 TO TOTAL_ROWS - 1:
                
                # A. Precharge
                SET_SIGNAL(RAS, HIGH)
                SET_SIGNAL(CAS, HIGH)
                WAIT(tRP)
                
                # B. The Handshake: CAS Low FIRST
                SET_SIGNAL(CAS, LOW)
                WAIT(tiny_delay)
                
                # C. Then RAS Low (Address bus is ignored!)
                SET_SIGNAL(RAS, LOW)
                
                # D. Wait for cycle
                WAIT(tRC) 
                
                # E. Reset
                SET_SIGNAL(RAS, HIGH)
                SET_SIGNAL(CAS, HIGH)
                
            timer = 0
            PRINT "✅ BURST REFRESH DONE"
D. CBR + Distributed Refresh 📅Concept: Every 15.6µs, send ONE "CBR Handshake". Simpler code because we don't need a row variable.CLASS CBR_Distributed_Controller:
    REFRESH_INTERVAL = 15.6_us
    timer = 0
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        IF timer >= REFRESH_INTERVAL:
            
            # 1. Pause CPU & Precharge
            SET_SIGNAL(RAS, HIGH)
            SET_SIGNAL(CAS, HIGH)
            WAIT(tRP)
            
            # 2. Trigger CBR
            SET_SIGNAL(CAS, LOW) # CAS First!
            WAIT(delay)
            SET_SIGNAL(RAS, LOW) # Then RAS
            
            # 3. Wait
            WAIT(tRC)
            
            # 4. Reset Signals
            SET_SIGNAL(RAS, HIGH)
            SET_SIGNAL(CAS, HIGH)
            
            timer = 0
3. Hidden Refresh 🕵️The "Piggyback" Mode.Requirement: Must follow a READ cycle.Mechanism: Keep CAS Low (Data Valid) while toggling RAS again.E. Hidden + Burst Refresh 💥Concept: This is rare/theoretical. Perform ONE dummy read, hold the data valid (CAS Low), and then toggle RAS 4096 times to refresh the whole chip while holding that one piece of data.CLASS Hidden_Burst_Controller:
    TOTAL_ROWS = 4096
    REFRESH_INTERVAL = 64_ms
    timer = 0
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        IF timer >= REFRESH_INTERVAL:
            
            # 1. Setup: Perform a Dummy Read to get CAS Low
            # (Assume address 0, bank 0)
            perform_read_command(addr=0)
            
            # At the end of the read, data is on bus, CAS is LOW.
            # Normally we would set CAS High here. WE DO NOT.
            ASSERT(CAS == LOW) 
            
            # 2. Burst Loop
            FOR i FROM 0 TO TOTAL_ROWS - 1:
                
                # Toggle RAS while CAS remains stuck LOW
                SET_SIGNAL(RAS, HIGH) # Precharge step
                WAIT(tRP)
                
                SET_SIGNAL(RAS, LOW)  # Refresh Trigger!
                # Because CAS is still Low, chip sees "Hidden Refresh"
                WAIT(tRAS)
                
            # 3. Finish
            SET_SIGNAL(RAS, HIGH)
            SET_SIGNAL(CAS, HIGH) # Finally release CAS
            
            timer = 0
F. Hidden + Distributed Refresh 📅Concept: Every 15.6µs, wait for the CPU to do a read. When it does, extend the cycle to sneak in a refresh.CLASS Hidden_Distributed_Controller:
    REFRESH_INTERVAL = 15.6_us
    timer = 0
    refresh_needed = FALSE
    
    FUNCTION run_cycle():
        timer = timer + 1
        
        # 1. Set Flag
        IF timer >= REFRESH_INTERVAL:
            refresh_needed = TRUE
            timer = 0
            
        # 2. Wait for a Read Operation
        IF current_state == READING_DATA_FINISHING:
            
            IF refresh_needed == TRUE:
                # "Steal" the end of the cycle
                
                # Normal Read state: CAS is Low, Data is Valid.
                # Instead of ending, we do:
                
                SET_SIGNAL(RAS, HIGH) # Cycle RAS High
                WAIT(tRP)
                
                SET_SIGNAL(RAS, LOW)  # Cycle RAS Low
                # CAS is still LOW from the read!
                # This triggers the Hidden Refresh.
                
                WAIT(tRC)
                
                # Now we return to Idle
                SET_SIGNAL(RAS, HIGH)
                SET_SIGNAL(CAS, HIGH)
                refresh_needed = FALSE
                
            ELSE:
                # Just end the read normally
                SET_SIGNAL(RAS, HIGH)
                SET_SIGNAL(CAS, HIGH)


```text
How Refresh Works?
1- Refresh cycles are generated by refresh
counter( either a refresh counter; as a part
of the memory or external counter as a part
of DRAM controller), which contains the
address of the row to be refreshed.
2- The row address is applied to the row
address lines.
3- The refresh cycle can be triggered by one
of the following ways: RAS-only refresh,
CAS-before-RAS refresh, or Hidden
refresh.
The standard triggering ways
• RAS-only refresh. A row address is placed on the
address lines and RAS is changed to 0. In this case,
the refresh addresses must be applied from outside
the DRAM chip, typically by an IC called a DRAM
controller.
• CAS-before-RAS refresh. The CAS is changed from
1 to 0 followed by a change from 1 to 0 on RAS.
• It appears as an illegal operation. In this case, the
incoming external row address will be discard , and
the memory will use its internal refresh counter.
• Additional refresh cycles can be performed by
changing RAS by the internal counter without
changing CAS.
Cont.,
• Hidden refresh. Following a normal read or
write, CAS is left at 0 and RAS is cycled,
effectively performing a CAS-before-RAS
refresh. During a hidden refresh, the output
data from the prior read remains valid. Thus,
the refresh is hidden. Unfortunately, the time
taken by the hidden refresh is significant, so
a subsequent read or write operation is
delayed.
• In all cases, note that the initiation of a
refresh is controlled externally by using the
RAS and CAS signals.
Refreshing Types
• Refreshes may be performed at evenly
spaced points in the refresh time, an
approach called distributed refresh.
• Alternatively, all refreshes may be
performed one after the other, an
approach called burst refresh
```