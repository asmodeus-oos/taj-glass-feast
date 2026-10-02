import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

import { cn } from "@/lib/utils";

type PolymorphicProps<T extends ElementType> = { as?: T; children: ReactNode } & Omit<
  ComponentPropsWithoutRef<T>,
  "as" | "children"
>;

/** Shared, logical-property layout building blocks for storefront and staff pages. */
export function Container<T extends ElementType = "div">({
  as,
  className,
  children,
  ...props
}: PolymorphicProps<T>) {
  const Tag = as ?? "div";
  return (
    <Tag className={cn("page-container", className)} {...props}>
      {children}
    </Tag>
  );
}

export function Section<T extends ElementType = "section">({
  as,
  className,
  children,
  ...props
}: PolymorphicProps<T>) {
  const Tag = as ?? "section";
  return (
    <Tag className={cn("py-[var(--space-section)]", className)} {...props}>
      {children}
    </Tag>
  );
}

export function Stack({ className, children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div className={cn("flex flex-col gap-[var(--space-stack)]", className)} {...props}>
      {children}
    </div>
  );
}

export function Cluster({ className, children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-[var(--space-stack)]", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function Grid({ className, children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div className={cn("auto-grid", className)} {...props}>
      {children}
    </div>
  );
}

export function SidebarLayout({ className, children, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn(
        "grid items-start gap-[var(--space-section)] lg:grid-cols-[minmax(15rem,0.32fr)_minmax(0,1fr)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
