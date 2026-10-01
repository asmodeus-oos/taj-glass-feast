import { createPortal } from "react-dom";

import { formatPrice } from "@/lib/format";

type TicketOrder = {
  order_number?: string | number;
  order_type?: string;
  created_at?: string;
  customer_name?: string;
  phone?: string;
  area?: string | null;
  address?: string | null;
  notes?: string | null;
  subtotal?: number;
  delivery_fee?: number;
  discount?: number;
  total?: number;
  payment_method?: string;
  order_items?: {
    name_ar?: string;
    name_en?: string;
    variant_ar?: string | null;
    variant_en?: string | null;
    options_ar?: string[] | null;
    options_en?: string[] | null;
    quantity: number;
    unit_price: number;
    notes?: string | null;
  }[];
};

/**
 * Renders the printable kitchen/receipt slip into a portal. The @media print
 * rules in styles.css hide everything except `.print-ticket` so the browser
 * prints an 80mm thermal slip.
 */
export function KitchenTicket({
  order,
  branchName,
  onClose,
}: {
  order: TicketOrder | null;
  branchName: string;
  onClose: () => void;
}) {
  if (!order || typeof document === "undefined") return null;

  const time = order.created_at ? new Date(order.created_at).toLocaleString() : "";

  return createPortal(
    <div className="print-ticket-portal fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 print:static print:bg-white print:p-0">
      {/* On-screen controls (hidden when printing) */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 print:hidden">
        <button
          type="button"
          onClick={onClose}
          className="tap rounded-full bg-background/90 px-4 py-2 text-xs font-black text-foreground shadow-md"
        >
          ← Close
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="tap rounded-full bg-accent px-4 py-2 text-xs font-black text-accent-foreground shadow-md"
        >
          🖨 Print
        </button>
      </div>

      <div className="print-ticket mt-12 max-h-[80vh] w-[300px] overflow-y-auto rounded-lg bg-white p-4 font-mono text-[12px] leading-relaxed text-black shadow-2xl print:mt-0 print:max-h-none print:w-[80mm] print:shadow-none">
        <div className="text-center">
          <p className="text-base font-black">TAJ MAHAL</p>
          <p>{branchName}</p>
          <p className="mt-1">— KITCHEN TICKET —</p>
        </div>
        <div className="my-2 border-t border-dashed border-black" />
        <p>Order: #{order.order_number}</p>
        <p>Type: {(order.order_type || "").toUpperCase()}</p>
        <p>Time: {time}</p>
        <div className="my-2 border-t border-dashed border-black" />
        <p>{order.customer_name}</p>
        {order.phone ? <p>Tel: {order.phone}</p> : null}
        {order.order_type === "delivery" && order.address ? (
          <p>
            {order.area ? `${order.area} — ` : ""}
            {order.address}
          </p>
        ) : null}
        <div className="my-2 border-t border-dashed border-black" />
        {(order.order_items ?? []).map((it, i) => (
          <div key={i} className="mb-1.5">
            <p className="font-bold">
              {it.quantity}× {it.name_en}
              {it.name_ar ? ` / ${it.name_ar}` : ""}
            </p>
            {it.variant_en || it.variant_ar ? (
              <p className="ps-3">• {it.variant_en ?? it.variant_ar}</p>
            ) : null}
            {(it.options_en ?? it.options_ar ?? []).length > 0 ? (
              <p className="ps-3">• {(it.options_en ?? it.options_ar ?? []).join(", ")}</p>
            ) : null}
            {it.notes ? <p className="ps-3 italic">note: {it.notes}</p> : null}
          </div>
        ))}
        <div className="my-2 border-t border-dashed border-black" />
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatPrice(order.subtotal ?? 0, "en")}</span>
        </div>
        {(order.discount ?? 0) > 0 ? (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{formatPrice(order.discount ?? 0, "en")}</span>
          </div>
        ) : null}
        {(order.delivery_fee ?? 0) > 0 ? (
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{formatPrice(order.delivery_fee ?? 0, "en")}</span>
          </div>
        ) : null}
        <div className="mt-1 flex justify-between border-t border-black pt-1 text-sm font-black">
          <span>TOTAL</span>
          <span>{formatPrice(order.total ?? 0, "en")}</span>
        </div>
        <p className="mt-1">Payment: {order.payment_method}</p>
        {order.notes ? <p className="mt-2 italic">Notes: {order.notes}</p> : null}
        <p className="mt-4 text-center text-[10px]">Thank you!</p>
      </div>
    </div>,
    document.body,
  );
}
