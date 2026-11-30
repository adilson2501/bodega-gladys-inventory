import { and, asc, count, eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { inventoryMovements, products } from "@/db/schema";
import { PredictionsClient } from "@/components/predictions/predictions-client";

export const instant = false;

export default async function PredictionsPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  await connection();
  const { product: requestedProductId } = await searchParams;
  const productRows = await db.select({ id: products.id, name: products.name, currentStock: products.currentStock, minimumStock: products.minimumStock }).from(products).where(and(eq(products.origin, "SYNTHETIC"), eq(products.isActive, true))).orderBy(asc(products.name));
  const movementRows = await db.select({ productId: inventoryMovements.productId, movementCount: count(inventoryMovements.id) }).from(inventoryMovements).innerJoin(products, eq(inventoryMovements.productId, products.id)).where(and(eq(inventoryMovements.origin, "SYNTHETIC"), eq(products.origin, "SYNTHETIC"))).groupBy(inventoryMovements.productId);
  const movementCounts = new Map(movementRows.map((row) => [row.productId, Number(row.movementCount)]));
  const productList = productRows.map((product) => ({ ...product, movementCount: movementCounts.get(product.id) ?? 0 }));
  const initialProductId = productList.some((product) => product.id === requestedProductId) ? requestedProductId ?? "" : productList[0]?.id ?? "";
  return <PredictionsClient products={productList} initialProductId={initialProductId} cutoffDate="2026-10-31" />;
}
