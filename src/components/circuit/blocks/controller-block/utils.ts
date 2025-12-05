export function createTransform(x: number, y: number): string {
  return `translate(${String(x)}, ${String(y)})`;
}
