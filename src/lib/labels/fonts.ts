export const LABEL_FONT_OPTIONS = [
  {
    value: 'Arial, Helvetica, sans-serif',
    label: 'Arial (Standard)',
    aliases: ['Arial', 'Arial, Helvetica, sans-serif'],
  },
  {
    value: 'var(--font-label-inter), Arial, Helvetica, sans-serif',
    label: 'Inter',
    aliases: ['Inter', 'Inter, sans-serif'],
  },
  {
    value: 'var(--font-label-roboto), Arial, Helvetica, sans-serif',
    label: 'Roboto',
    aliases: ['Roboto', 'Roboto, sans-serif'],
  },
  {
    value: 'var(--font-label-dm-sans), Arial, Helvetica, sans-serif',
    label: 'DM Sans',
    aliases: ['DM Sans', 'DM Sans, sans-serif'],
  },
  {
    value: 'var(--font-label-barlow), Arial, Helvetica, sans-serif',
    label: 'Barlow',
    aliases: ['Barlow', 'Barlow, sans-serif'],
  },
  {
    value: 'var(--font-label-nunito), Arial, Helvetica, sans-serif',
    label: 'Nunito',
    aliases: ['Nunito', 'Nunito, sans-serif'],
  },
];

export function normalizeLabelFontFamily(value: string | null | undefined): string {
  const normalized = (value ?? '').trim();
  if (!normalized) return LABEL_FONT_OPTIONS[0].value;

  const match = LABEL_FONT_OPTIONS.find(
    (option) =>
      option.value === normalized ||
      option.aliases.some((alias) => alias.toLowerCase() === normalized.toLowerCase()),
  );

  return match?.value ?? normalized;
}
