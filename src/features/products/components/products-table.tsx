import { Pencil } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setProductActiveAction } from "@/features/products/actions";
import { PRODUCT_CATEGORY_LABELS } from "@/features/products/constants";
import type { Product, SalesProduct } from "@/features/products/types";
import { formatAED } from "@/lib/money";
import { cn } from "@/lib/utils";

function SellingPrices({ product }: { product: SalesProduct }) {
  if (product.sellingTransportFils === null) return <>{formatAED(product.sellingFils)}</>;
  return (
    <div className="grid text-xs leading-snug">
      <span>{formatAED(product.sellingFils)} collect</span>
      <span>{formatAED(product.sellingTransportFils)} delivered</span>
    </div>
  );
}

/** Admin view: cost prices and Edit / Deactivate controls. */
export function AdminProductsTable({ products }: { products: Product[] }) {
  if (products.length === 0)
    return (
      <EmptyState
        title="No products yet"
        description="Add a product to start building the catalogue."
      />
    );

  return (
    // Compact enough that the Edit button stays on screen; the actions column also stays put if a
    // narrow window has to scroll.
    <Table className="[&_td]:px-3 [&_th]:px-3">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Product</TableHead>
          <TableHead scope="col">Category</TableHead>
          <TableHead scope="col">Unit</TableHead>
          <TableHead scope="col">Cost</TableHead>
          <TableHead scope="col">Selling</TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col" className="bg-secondary sticky right-0 text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => {
          const faded = cn(!product.isActive && "opacity-60");
          return (
            <TableRow key={product.id}>
              <TableCell className={cn("whitespace-normal", faded)}>
                <Link
                  href={`/admin/products/${product.id}`}
                  className="text-primary font-medium underline-offset-4 hover:underline"
                >
                  {product.name}
                </Link>
                <span className="text-muted-foreground block font-mono text-xs">{product.sku}</span>
              </TableCell>
              <TableCell className={faded}>
                <Pill tone={product.category === "seed" ? "gold" : "lime"}>
                  {PRODUCT_CATEGORY_LABELS[product.category]}
                </Pill>
              </TableCell>
              <TableCell className={cn("whitespace-normal", faded)}>{product.unit}</TableCell>
              <TableCell className={faded}>{formatAED(product.costFils)}</TableCell>
              <TableCell className={faded}>
                <SellingPrices product={product} />
              </TableCell>
              <TableCell className={faded}>
                <Pill tone={product.isActive ? "green" : "slate"}>
                  {product.isActive ? "Active" : "Inactive"}
                </Pill>
              </TableCell>
              <TableCell className="bg-card sticky right-0">
                <div className="flex justify-end gap-1.5">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    <Pencil aria-hidden /> Edit<span className="sr-only"> {product.name}</span>
                  </Link>
                  <form action={setProductActiveAction}>
                    <input type="hidden" name="id" value={product.id} />
                    <input type="hidden" name="active" value={String(!product.isActive)} />
                    <Button type="submit" variant="ghost" size="sm">
                      {product.isActive ? "Deactivate" : "Activate"}
                      <span className="sr-only"> {product.name}</span>
                    </Button>
                  </form>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

/** User view: read-only, selling prices only (no cost). */
export function SalesProductsTable({ products }: { products: SalesProduct[] }) {
  if (products.length === 0) {
    return (
      <EmptyState
        title="No products available"
        description="Products added by an admin will appear here."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">SKU</TableHead>
          <TableHead scope="col">Product</TableHead>
          <TableHead scope="col">Category</TableHead>
          <TableHead scope="col">Unit</TableHead>
          <TableHead scope="col">Selling price</TableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.id}>
            <TableCell className="font-mono text-xs">{product.sku}</TableCell>
            <TableCell className="font-medium">
              <Link
                href={`/user/products/${product.id}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {product.name}
              </Link>
            </TableCell>
            <TableCell>
              <Pill tone={product.category === "seed" ? "gold" : "lime"}>
                {PRODUCT_CATEGORY_LABELS[product.category]}
              </Pill>
            </TableCell>
            <TableCell>{product.unit}</TableCell>
            <TableCell>
              <SellingPrices product={product} />
            </TableCell>
            <TableCell className="text-right">
              <Link
                href={`/user/products/${product.id}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Price history<span className="sr-only"> of {product.name}</span>
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
