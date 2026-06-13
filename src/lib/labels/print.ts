/**
 * Triggers the browser print dialog. The actual A4 layout is controlled by the
 * `@media print` rules in globals.css, which hide everything except the
 * elements inside the `.print-sheet` container.
 */
export function printLabels() {
  if (typeof window !== 'undefined') {
    window.print();
  }
}
