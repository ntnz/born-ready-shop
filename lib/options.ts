// option helpers with no db stuff in them, so the product form can use them in the browser too

// the size tick boxes on the product form, in order
export const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

// commas/colons would break the "Size: S, M" format so they become spaces
export function cleanOption(v: string) {
  return v.replace(/[,:\s]+/g, " ").trim();
}

// "S", "Black" -> "S / Black". either can be blank
export function variantLabel(size: string, colour: string) {
  return [size, colour].filter(Boolean).join(" / ");
}

// "Size: S, M, L\nColour: Black, White" -> [{ name: "Size", values: [...] }, ...]
export function parseOptions(text: string) {
  return text
    .split("\n")
    .map((line) => {
      const [name, rest = ""] = line.split(":");
      const values = rest
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      return { name: name.trim(), values };
    })
    .filter((o) => o.name && o.values.length);
}
