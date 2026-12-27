export default function compactNumber(number, options) {
  const formatted = new Intl.NumberFormat(undefined, {
    notation: "compact",
  }).format(number);
  const [, value, unit] = formatted.match(/^([\d.,]*)(.*)$/);

  return options.fn({ value, unit: unit === "k" ? "K" : unit });
}
