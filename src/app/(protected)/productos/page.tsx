import { connection } from "next/server";
import { and, asc, count, eq } from "drizzle-orm";

import { db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { getProductOriginCounts } from "@/lib/products/catalog";

import {
  ProductsClient,
  type ProductListItem,
} from "@/components/products/products-client";

export const instant = false;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();

  const query = ((await searchParams).q ?? "").trim();
  const productRows = await db
    .select({
      id: products.id,
      origin: products.origin,
      sourceBatchId: products.sourceBatchId,
      name: products.name,
      category: products.category,
       barcode: products.barcode,
       sellingPrice: products.sellingPrice,
       purchaseCost: products.purchaseCost,
       unitOfMeasure: products.unitOfMeasure,
       isActive: products.isActive,
      currentStock: products.currentStock,
      minimumStock: products.minimumStock,
    })
    .from(products)
    .orderBy(asc(products.name));

  const movementRows = await db
    .select({ productId: inventoryMovements.productId, movementCount: count(inventoryMovements.id) })
    .from(inventoryMovements)
    .innerJoin(products, eq(inventoryMovements.productId, products.id))
    .where(and(eq(inventoryMovements.origin, "SYNTHETIC"), eq(products.origin, "SYNTHETIC")))
    .groupBy(inventoryMovements.productId);
  const movementCounts = new Map(movementRows.map((row) => [row.productId, Number(row.movementCount)]));
  const productList: ProductListItem[] = productRows.map((product) => ({
    ...product,
    movementCount: movementCounts.get(product.id) ?? 0,
  }));
  const originCounts = getProductOriginCounts(productList);

  return <ProductsClient products={productList} searchQuery={query} originCounts={originCounts} />;
}
