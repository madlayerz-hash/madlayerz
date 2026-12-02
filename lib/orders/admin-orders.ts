import type { SupabaseClient } from '@supabase/supabase-js';

export interface AdminOrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPriceClp: number;
  variantName: string | null;
  imageUrl: string | null;
}

export interface AdminOrder {
  id: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: 'domicilio' | 'retiro';
  region: string | null;
  address: string | null;
  shippingCostClp: number;
  subtotalClp: number;
  totalClp: number;
  paymentMethod: string;
  status: string;
  stage: string;
  stageUpdatedAt: string | null;
  items: AdminOrderItem[];
}

const ORDER_SELECT = `
  id, created_at, customer_name, customer_email, customer_phone, delivery_method, region, address,
  shipping_cost_clp, subtotal_clp, total_clp, payment_method, status, stage, stage_updated_at,
  order_items ( product_id, quantity, unit_price_clp, variant_name,
    products ( name, image_url, product_variants ( name, image_url ) ) )
`;

interface Row {
  id: string;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_method: 'domicilio' | 'retiro';
  region: string | null;
  address: string | null;
  shipping_cost_clp: number;
  subtotal_clp: number;
  total_clp: number;
  payment_method: string;
  status: string;
  stage: string | null;
  stage_updated_at: string | null;
  order_items:
    | {
        product_id: string;
        quantity: number;
        unit_price_clp: number;
        variant_name: string | null;
        products: {
          name: string;
          image_url: string | null;
          product_variants: { name: string; image_url: string | null }[] | null;
        } | null;
      }[]
    | null;
}

export function mapAdminOrder(row: Row): AdminOrder {
  return {
    id: row.id,
    createdAt: row.created_at,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    deliveryMethod: row.delivery_method,
    region: row.region,
    address: row.address,
    shippingCostClp: row.shipping_cost_clp,
    subtotalClp: row.subtotal_clp,
    totalClp: row.total_clp,
    paymentMethod: row.payment_method,
    status: row.status,
    // Sin la migración 0012 la columna no existe todavía: se trata como «nuevo».
    stage: row.stage ?? 'nuevo',
    stageUpdatedAt: row.stage_updated_at,
    items: (row.order_items ?? []).map((item) => {
      const variant = item.products?.product_variants?.find((v) => v.name === item.variant_name);
      return {
        productId: item.product_id,
        name: item.products?.name ?? 'Producto eliminado',
        quantity: item.quantity,
        unitPriceClp: item.unit_price_clp,
        variantName: item.variant_name,
        imageUrl: variant?.image_url ?? item.products?.image_url ?? null,
      };
    }),
  };
}

export async function fetchAdminOrders(client: SupabaseClient): Promise<AdminOrder[]> {
  const { data, error } = await client.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(mapAdminOrder);
}

export async function fetchAdminOrder(client: SupabaseClient, id: string): Promise<AdminOrder | null> {
  const { data, error } = await client.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? mapAdminOrder(data as unknown as Row) : null;
}

/** Número para wa.me: sólo dígitos; un celular chileno de 9 dígitos recibe el 56. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`;
  return digits;
}

export async function fetchAdminOrdersByStage(client: SupabaseClient, stages: string[]): Promise<AdminOrder[]> {
  const { data, error } = await client
    .from('orders')
    .select(ORDER_SELECT)
    .in('stage', stages)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(mapAdminOrder);
}
