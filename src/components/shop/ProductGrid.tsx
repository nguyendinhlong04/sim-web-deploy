import ProductCard from "./ProductCard";
import type { ProductCardData } from "@/lib/simcard";

type Props = { products: ProductCardData[]; className?: string };

export default function ProductGrid({
  products,
  className = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
}: Props) {
  return (
    <div className={`grid gap-3 sm:gap-4 lg:gap-[22px] ${className}`}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
