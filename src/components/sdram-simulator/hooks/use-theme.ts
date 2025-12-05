import { useEffect } from "react";

export const useTheme = (theme: string) => {
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
};
