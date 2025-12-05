export function createMouseEnterHandler(
  componentId: string,
  handleMouseEnter: (componentId: string, e: React.MouseEvent<SVGGElement>) => void
) {
  return (e: React.MouseEvent<SVGGElement>) => {
    handleMouseEnter(componentId, e);
  };
}

export function createClickHandler(
  componentId: string,
  handleClick: (componentId: string, e: React.MouseEvent<SVGGElement>) => void
) {
  return (e: React.MouseEvent<SVGGElement>) => {
    handleClick(componentId, e);
  };
}

export function isControllerActive(activeComponents: string[]): boolean {
  return activeComponents.some(c =>
    ["ADDRESS_REG", "ROW_MUX", "ROW_LATCH", "COLUMN_COUNTER", "REFRESH_COUNTER", "FSM"].includes(c)
  );
}

export function isMemoryActive(activeComponents: string[]): boolean {
  return activeComponents.some(c =>
    ["ROW_DECODER", "COLUMN_DECODER", "MEMORY_ARRAY", "SENSE_AMPS", "DATA_OUTPUT_REG", "DATA_INPUT_REG"].includes(c)
  );
}
