import { normalizeProductQuery, productMatchesQuery } from "./search";

export type CatalogOrigin = "REAL" | "SYNTHETIC" | "UNCLASSIFIED";
export type CatalogProduct = { origin: CatalogOrigin; name: string; category: string | null; barcode: string | null; currentStock: number; minimumStock: number };
export type CatalogOriginFilter = "ALL" | "OPERATIONAL" | "SYNTHETIC";
export type CatalogStockFilter = "ALL" | "LOW" | "OUT";

export function getProductOriginCounts(products: CatalogProduct[]) {
  return products.reduce<Record<CatalogOrigin, number>>((counts, product) => {
    counts[product.origin] += 1;
    return counts;
  }, { REAL: 0, SYNTHETIC: 0, UNCLASSIFIED: 0 });
}

export function filterCatalogProducts<T extends CatalogProduct>(products: T[], query: string, originFilter: CatalogOriginFilter, stockFilter: CatalogStockFilter) {
  const normalizedQuery = normalizeProductQuery(query);
  return products.filter((product) => {
    const matchesOrigin = originFilter === "ALL" || (originFilter === "SYNTHETIC" ? product.origin === "SYNTHETIC" : product.origin !== "SYNTHETIC");
    const matchesStock = stockFilter === "ALL" || (stockFilter === "OUT" ? product.currentStock === 0 : product.currentStock <= product.minimumStock);
    return matchesOrigin && matchesStock && productMatchesQuery(product, normalizedQuery);
  });
}

export function paginateCatalogProducts<T>(products: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(products.length / pageSize));
  const safePage = Math.min(Math.max(page, 1), pageCount);
  return { items: products.slice((safePage - 1) * pageSize, safePage * pageSize), page: safePage, pageCount };
}
