// View mode configuration
export interface ViewModeConfig {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Select option type for configuration dropdowns
export interface SelectOption {
  value: string;
  label: string;
}
