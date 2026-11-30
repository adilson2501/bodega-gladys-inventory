import { describe, expect, it } from "vitest";

import {
  findExactProduct,
  getScannerKeyBehavior,
  normalizeProductQuery,
  productMatchesQuery,
  searchProducts,
} from "../src/lib/products/search";
import { filterCatalogProducts, getProductOriginCounts, paginateCatalogProducts } from "../src/lib/products/catalog";

const products = [
  { name: "Arroz Extra", category: "Abarrotes", barcode: " 775123 4567890 " },
  { name: "Leche Gloria", category: "Lácteos", barcode: "7750001112223" },
  { name: "Azúcar Rubia", category: "Abarrotes", barcode: null },
];

describe("product search", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeProductQuery("  LECHE   Gloria ")).toBe("leche gloria");
    expect(productMatchesQuery(products[1], " leche gloria ")).toBe(true);
  });

  it("searches by partial name, category, and barcode", () => {
    expect(searchProducts(products, "arroz")).toHaveLength(1);
    expect(searchProducts(products, "abarrotes")).toHaveLength(2);
    expect(searchProducts(products, "7751234567890")[0]?.name).toBe("Arroz Extra");
  });

  it("returns bounded results and handles unknown barcodes", () => {
    expect(searchProducts(Array.from({ length: 20 }, (_, index) => ({ name: `Producto ${index}`, category: null, barcode: `${index}` })), "producto")).toHaveLength(8);
    expect(findExactProduct(products, "0000000000000")).toBeUndefined();
  });
});

describe("unified product catalog", () => {
  const catalog = [
    { origin: "REAL" as const, name: "Arroz", category: "Abarrotes", barcode: null, currentStock: 4, minimumStock: 2 },
    { origin: "UNCLASSIFIED" as const, name: "Leche", category: "Lácteos", barcode: null, currentStock: 0, minimumStock: 2 },
    { origin: "SYNTHETIC" as const, name: "Demo Snack", category: "ML", barcode: null, currentStock: 5, minimumStock: 1 },
  ];

  it("counts every origin without reclassifying records", () => {
    expect(getProductOriginCounts(catalog)).toEqual({ REAL: 1, SYNTHETIC: 1, UNCLASSIFIED: 1 });
    expect(filterCatalogProducts(catalog, "", "OPERATIONAL", "ALL")).toHaveLength(2);
    expect(filterCatalogProducts(catalog, "demo", "SYNTHETIC", "ALL")).toHaveLength(1);
  });

  it("applies search and stock filters before bounded pagination", () => {
    const filtered = filterCatalogProducts(catalog, "", "ALL", "OUT");
    expect(filtered.map((product) => product.name)).toEqual(["Leche"]);
    expect(paginateCatalogProducts(Array.from({ length: 21 }, (_, index) => index), 2, 20)).toEqual({ items: [20], page: 2, pageCount: 2 });
  });
});

describe("scanner key behavior", () => {
  it("commits Enter, preserves Tab navigation, and ignores empty values", () => {
    expect(getScannerKeyBehavior("Enter", "7750001112223")).toBe("commit");
    expect(getScannerKeyBehavior("Tab", "7750001112223")).toBe("tab");
    expect(getScannerKeyBehavior("Enter", "   ")).toBe("ignore");
  });
});
