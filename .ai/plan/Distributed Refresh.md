**Distributed Refresh** makes the "Race Condition"  happen **constantly** (every few microseconds), whereas Burst Refresh only creates that risk once every few milliseconds.

Because the interruptions are so frequent, the arbitration logic must be very precise to ensure the CPU doesn't notice the stutter.

Here is the breakdown.

-----

# 📅 Distributed Refresh: The "Daily Chores" Method

## 1\. The Book Text 📖

From **Lec 3-2.pdf, Page 26**:

> "The refresh interval for distributed refresh = 64 ms / 4096 = 15.6 microseconds (µs)."
> "Time R/W = 15.6 µs - 60 ns"
> "The DRAM controller must initiate a refresh every 15.6 µs for distributed refresh."

## 2\. The Analogy: Cleaning Your Room 🧹

  * **Burst Refresh:** You ignore your room for a month (64ms), then spend an entire Saturday (0.25ms) cleaning everything. You cannot study or play games all Saturday.
  * **Distributed Refresh:** You pick up **one** sock every 15 minutes (15.6µs). It only takes 1 second (60ns). You can study almost continuously, with tiny 1-second pauses.

## 3\. How the "Traffic Cop" Changes

The logic remains: **Priority 1 = Refresh, Priority 2 = Read.**
However, the **Timing Constants** change drastically.

### The "Slack" Calculation

You are worried about a Read blocking a Refresh. Let's look at the Distributed timeline:

1.  **The Goal:** You must refresh Row X.
2.  **The Timer:** You have **15,600 nanoseconds** (15.6µs) before the next row needs attention.
3.  **The Conflict:** A "Long" Burst Read takes **\~50 nanoseconds**.

**The Result:** Even if the Refresh Timer goes off *exactly* when a Burst Read starts, the Refresh is delayed by 50ns.

  * Total Cycle: 15,600ns.
  * Delay: 50ns.
  * **Safety:** You are delayed by 0.3%. It is irrelevant\!

-----

## 4\. The Code: Adapting for Distributed Mode 💻

The only thing that changes in your code is the `REFRESH_INTERVAL` constant.

```python
CLASS Distributed_DRAM_Controller:
    
    # --- CONFIGURATION ---
    CLOCK_SPEED = 100_MHz (10ns per tick)
    
    # Burst Refresh: 64ms = 6,400,000 ticks
    # Distributed Refresh: 15.6us = 1,560 ticks
    REFRESH_INTERVAL = 1560 
    
    timer = 0

    FUNCTION run_clock_cycle():
        timer = timer + 1
        
        # 1. THE TRIGGER
        # In Distributed mode, this happens CONSTANTLY.
        # The FSM must be ready to switch modes fast.
        IF timer >= REFRESH_INTERVAL:
            flag_refresh_needed = TRUE
            timer = 0 # Reset for the NEXT row immediately

        # 2. THE ARBITER (Same Logic!)
        CASE current_state:
            STATE IDLE:
                IF flag_refresh_needed:
                    # Pause everything for 60ns
                    current_state = REFRESHING 
                ELSE:
                    process_cpu_requests()
            
            STATE READING:
                # If a refresh flag pops up HERE, we finish the burst.
                # Delaying the refresh by 4-8 ticks is fine.
                # We have 1560 ticks before the NEXT one is due.
                continue_burst()
```

### 🧠 Advanced Note: The "Refresh Queue"

In real high-performance controllers (like in your PC), they use a **Refresh Queue (Credit System)**.

  * If the CPU is idle, the controller might do 3 or 4 distributed refreshes *early* (ahead of schedule).
  * This builds up "Credit."
  * Then, if a huge stream of data comes in, the controller can skip the next few 15.6µs triggers because it is already ahead of schedule\!
  * This prevents those tiny 60ns stutters from slowing down a high-speed game or video render.

### Summary

  * **Logic:** Identical (Wait for burst -\> Block CPU -\> Refresh -\> Resume).
  * **Risk:** Actually **lower**. Delaying a "Daily Chore" by 5 minutes is less risky than delaying a "Month-Long Clean" when the house is already a mess.
  * **Experience:** The CPU sees a steady stream of data with tiny, almost invisible gaps, rather than one huge freeze.