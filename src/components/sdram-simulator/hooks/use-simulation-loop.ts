import { useEffect, useRef } from "react";

export const useSimulationLoop = (isRunning: boolean, speed: number, advanceTick: () => void) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning) {
      const tickInterval = 100 / speed;
      intervalRef.current = setInterval(() => {
        advanceTick();
      }, tickInterval);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, speed, advanceTick]);
};
