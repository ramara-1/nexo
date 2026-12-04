import { sql } from "./db";

export type Product = {
  id: string;
  name: string;
  volume: string;
  notes: string;
  price: number;
  stock: number;
  image: string;
  gradient: string;
};

export type SaleItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
};

export type Sale = {
  id: string;
  clientName: string;
  clientPhone: string;
  purchaseDate: string;
  dueDate: string | null;
  paidDate: string | null;
  address: string;
  items: SaleItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  status: "PAGO" | "PENDENTE";
  origin: "LOJA" | "ONLINE";
};

export type CaixaMovement = {
  id: string;
  type: "SANGRIA" | "SUPRIMENTO";
  amount: number;
  reason: string;
  date: string;
};

export type Caixa = {
  isOpen: boolean;
  openedAt: string | null;
  initialAmount: number;
  movements: CaixaMovement[];
};

export type StoreConfig = {
  storeName: string;
  whatsapp: string;
  defaultDeliveryFee: number;
};

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "bs1",
    name: "Vanilla Kiss",
    volume: "200ml",
    notes:
      "Baunilha cremosa de Madagascar, caramelo suave e toque quente de âmbar.",
    price: 49.9,
    stock: 15,
    image: "",
    gradient: "from-amber-500/30 via-rose-500/20 to-noir-900",
  },
  {
    id: "bs2",
    name: "Morango & Chantilly",
    volume: "200ml",
    notes:
      "Morangos silvestres frescos envolvidos em creme doce e açúcar cristal.",
    price: 45.0,
    stock: 12,
    image: "",
    gradient: "from-rose-600/35 via-pink-500/20 to-noir-900",
  },
  {
    id: "bs3",
    name: "Flor de Cerejeira",
    volume: "200ml",
    notes: "Pétalas delicadas de sakura, pêra suculenta e almíscar branco.",
    price: 52.0,
    stock: 10,
    image: "",
    gradient: "from-fuchsia-500/30 via-pink-400/20 to-noir-900",
  },
  {
    id: "bs4",
    name: "Coco & Baunilha Solar",
    volume: "250ml",
    notes:
      "Água de coco gelada, flores brancas tropicais e baunilha dourada.",
    price: 55.0,
    stock: 8,
    image: "",
    gradient: "from-yellow-500/25 via-amber-500/20 to-noir-900",
  },
];

function num(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return 0;
}

async function ensureSeedProducts(): Promise<void> {
  const rows = await sql<{ count: string }>(
    "select count(*)::text as count from products",
  );
  if (Number(rows[0]?.count ?? 0) > 0) return;
  for (const p of DEFAULT_PRODUCTS) {
    await sql(
      `insert into products (id, name, volume, notes, price, stock, image, gradient)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (id) do nothing`,
      [p.id, p.name, p.volume, p.notes, p.price, p.stock, p.image, p.gradient],
    );
  }
}

export async function getProducts(): Promise<Product[]> {
  await ensureSeedProducts();
  const rows = await sql<{
    id: string;
    name: string;
    volume: string;
    notes: string;
    price: unknown;
    stock: number;
    image: string;
    gradient: string;
  }>("select * from products order by name asc");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    volume: r.volume,
    notes: r.notes,
    price: num(r.price),
    stock: Number(r.stock),
    image: r.image ?? "",
    gradient: r.gradient,
  }));
}

export async function replaceProducts(products: Product[]): Promise<void> {
  await sql("delete from products");
  for (const p of products) {
    await sql(
      `insert into products (id, name, volume, notes, price, stock, image, gradient)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        p.id,
        p.name,
        p.volume,
        p.notes ?? "",
        Number(p.price) || 0,
        Number(p.stock) || 0,
        p.image ?? "",
        p.gradient ||
          "from-rosebrand-500/30 via-fuchsia-500/20 to-noir-900",
      ],
    );
  }
}

export async function getSales(): Promise<Sale[]> {
  const rows = await sql<{
    id: string;
    client_name: string;
    client_phone: string;
    purchase_date: string;
    due_date: string | null;
    paid_date: string | null;
    address: string;
    items: SaleItem[] | string;
    subtotal: unknown;
    delivery_fee: unknown;
    total: unknown;
    payment_method: string;
    status: "PAGO" | "PENDENTE";
    origin: "LOJA" | "ONLINE";
  }>("select * from sales order by purchase_date desc, id desc");
  return rows.map((r) => ({
    id: r.id,
    clientName: r.client_name,
    clientPhone: r.client_phone ?? "",
    purchaseDate: r.purchase_date,
    dueDate: r.due_date,
    paidDate: r.paid_date,
    address: r.address ?? "",
    items:
      typeof r.items === "string"
        ? (JSON.parse(r.items) as SaleItem[])
        : r.items ?? [],
    subtotal: num(r.subtotal),
    deliveryFee: num(r.delivery_fee),
    total: num(r.total),
    paymentMethod: r.payment_method,
    status: r.status,
    origin: r.origin,
  }));
}

export async function replaceSales(sales: Sale[]): Promise<void> {
  await sql("delete from sales");
  for (const s of sales) {
    await sql(
      `insert into sales (
         id, client_name, client_phone, purchase_date, due_date, paid_date,
         address, items, subtotal, delivery_fee, total, payment_method, status, origin
       ) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14)`,
      [
        s.id,
        s.clientName,
        s.clientPhone ?? "",
        s.purchaseDate,
        s.dueDate || null,
        s.paidDate || null,
        s.address ?? "",
        JSON.stringify(s.items ?? []),
        Number(s.subtotal) || 0,
        Number(s.deliveryFee) || 0,
        Number(s.total) || 0,
        s.paymentMethod || "Pix",
        s.status || "PENDENTE",
        s.origin || "LOJA",
      ],
    );
  }
}

export async function getCaixa(): Promise<Caixa> {
  const stateRows = await sql<{
    is_open: boolean;
    opened_at: string | null;
    initial_amount: unknown;
  }>("select is_open, opened_at, initial_amount from caixa_state where id = 1");
  const movRows = await sql<{
    id: string;
    type: "SANGRIA" | "SUPRIMENTO";
    amount: unknown;
    reason: string;
    date: string;
  }>("select id, type, amount, reason, date from caixa_movements order by date asc, id asc");
  const state = stateRows[0];
  return {
    isOpen: Boolean(state?.is_open),
    openedAt: state?.opened_at ?? null,
    initialAmount: num(state?.initial_amount),
    movements: movRows.map((m) => ({
      id: m.id,
      type: m.type,
      amount: num(m.amount),
      reason: m.reason ?? "",
      date: m.date,
    })),
  };
}

export async function replaceCaixa(caixa: Caixa): Promise<void> {
  await sql(
    `insert into caixa_state (id, is_open, opened_at, initial_amount, updated_at)
     values (1, $1, $2, $3, now())
     on conflict (id) do update set
       is_open = excluded.is_open,
       opened_at = excluded.opened_at,
       initial_amount = excluded.initial_amount,
       updated_at = now()`,
    [Boolean(caixa.isOpen), caixa.openedAt, Number(caixa.initialAmount) || 0],
  );
  await sql("delete from caixa_movements");
  for (const m of caixa.movements ?? []) {
    await sql(
      `insert into caixa_movements (id, type, amount, reason, date)
       values ($1, $2, $3, $4, $5)`,
      [
        m.id,
        m.type,
        Number(m.amount) || 0,
        m.reason ?? "",
        m.date,
      ],
    );
  }
}

export async function getConfig(): Promise<StoreConfig> {
  const rows = await sql<{
    store_name: string;
    whatsapp: string;
    default_delivery_fee: unknown;
  }>(
    "select store_name, whatsapp, default_delivery_fee from store_config where id = 1",
  );
  const row = rows[0];
  return {
    storeName: row?.store_name || "Ressoar Body Splash",
    whatsapp: row?.whatsapp || "5588999999999",
    defaultDeliveryFee: num(row?.default_delivery_fee) || 7,
  };
}

export async function replaceConfig(config: StoreConfig): Promise<void> {
  await sql(
    `insert into store_config (id, store_name, whatsapp, default_delivery_fee, updated_at)
     values (1, $1, $2, $3, now())
     on conflict (id) do update set
       store_name = excluded.store_name,
       whatsapp = excluded.whatsapp,
       default_delivery_fee = excluded.default_delivery_fee,
       updated_at = now()`,
    [
      config.storeName || "Ressoar Body Splash",
      config.whatsapp || "",
      Number(config.defaultDeliveryFee) || 0,
    ],
  );
}

export async function getBootstrap() {
  const [products, sales, caixa, config] = await Promise.all([
    getProducts(),
    getSales(),
    getCaixa(),
    getConfig(),
  ]);
  return { products, sales, caixa, config };
}

export type OnlineOrderInput = {
  clientName: string;
  clientPhone: string;
  address: string;
  deliveryType: "ENTREGA" | "RETIRADA";
  paymentMethod: string;
  dueDate?: string | null;
  items: { productId: string; qty: number }[];
};

function sanitizeText(value: unknown, max = 200): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

export async function createOnlineOrder(input: OnlineOrderInput): Promise<Sale> {
  const clientName = sanitizeText(input.clientName, 120);
  const clientPhone = sanitizeText(input.clientPhone, 40);
  if (!clientName || !clientPhone) {
    throw new Error("Nome e WhatsApp são obrigatórios");
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("Pedido sem itens");
  }
  if (input.items.length > 30) {
    throw new Error("Pedido grande demais");
  }

  const products = await getProducts();
  const byId = new Map(products.map((p) => [p.id, p]));
  const lineItems: SaleItem[] = [];
  for (const raw of input.items) {
    const productId = sanitizeText(raw.productId, 64);
    const qty = Math.floor(Number(raw.qty) || 0);
    if (!productId || qty < 1 || qty > 99) {
      throw new Error("Quantidade inválida");
    }
    const product = byId.get(productId);
    if (!product) throw new Error("Produto não encontrado");
    if (product.stock < qty) {
      throw new Error(`Estoque insuficiente para ${product.name}`);
    }
    lineItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      qty,
    });
  }

  const config = await getConfig();
  const deliveryType = input.deliveryType === "RETIRADA" ? "RETIRADA" : "ENTREGA";
  const deliveryFee = deliveryType === "ENTREGA" ? config.defaultDeliveryFee : 0;
  const address =
    deliveryType === "ENTREGA" ? sanitizeText(input.address, 300) : "Retirada na Loja";
  if (deliveryType === "ENTREGA" && !address) {
    throw new Error("Endereço obrigatório para entrega");
  }

  const allowedPay = new Set([
    "Pix",
    "Dinheiro",
    "Dinheiro na Entrega",
    "Cartão de Crédito",
    "Cartão de Débito",
    "A Prazo / Fiado",
  ]);
  const paymentMethod = sanitizeText(input.paymentMethod, 40);
  if (!allowedPay.has(paymentMethod)) {
    throw new Error("Forma de pagamento inválida");
  }

  const today = new Date();
  const purchaseDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  let dueDate = purchaseDate;
  if (paymentMethod === "A Prazo / Fiado") {
    dueDate = sanitizeText(input.dueDate, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      throw new Error("Data de pagamento obrigatória");
    }
  }

  const subtotal = lineItems.reduce((s, i) => s + i.price * i.qty, 0);
  const sale: Sale = {
    id: `ONL-${String(Date.now()).slice(-6)}`,
    clientName,
    clientPhone,
    purchaseDate,
    dueDate,
    paidDate: null,
    address,
    items: lineItems,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    paymentMethod,
    status: "PENDENTE",
    origin: "ONLINE",
  };

  for (const item of lineItems) {
    await sql(`update products set stock = stock - $1, updated_at = now() where id = $2`, [
      item.qty,
      item.productId,
    ]);
  }

  await sql(
    `insert into sales (
       id, client_name, client_phone, purchase_date, due_date, paid_date,
       address, items, subtotal, delivery_fee, total, payment_method, status, origin
     ) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14)`,
    [
      sale.id,
      sale.clientName,
      sale.clientPhone,
      sale.purchaseDate,
      sale.dueDate,
      sale.paidDate,
      sale.address,
      JSON.stringify(sale.items),
      sale.subtotal,
      sale.deliveryFee,
      sale.total,
      sale.paymentMethod,
      sale.status,
      sale.origin,
    ],
  );

  return sale;
}
