-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES  (1:1 with auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  address text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- PRODUCTS  (replaces water_price + bottle_sizes)
-- ============================================================
create table products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,                 -- e.g. "20L Bottle"
  size_litres numeric not null,
  price numeric not null,             -- current selling price, admin-editable
  stock_quantity int not null default 0,   -- filled bottles ready to sell
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- INVENTORY TRANSACTIONS  (audit ledger for stock movement)
-- ============================================================
create table inventory_transactions (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references products(id),
  type text not null check (type in
    ('filled_stock_in','filled_stock_out','empty_stock_in','empty_stock_out')),
  change_amount int not null,
  reason text,
  order_id uuid,                      -- set below via FK once orders exists
  performed_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ============================================================
-- ORDERS  (a single shop purchase)
-- ============================================================
create table orders (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references profiles(id),
  product_id uuid not null references products(id),
  quantity int not null check (quantity > 0),
  unit_price numeric not null,        -- price snapshot at time of sale
  total_price numeric not null,
  empty_bottles_returned int not null default 0,
  payment_status text not null default 'paid' check (payment_status in ('paid','pending')),
  processed_by uuid references profiles(id),   -- admin who handled the sale
  notes text,
  created_at timestamptz not null default now()
);

alter table inventory_transactions
  add constraint inventory_transactions_order_fk
  foreign key (order_id) references orders(id);

-- ============================================================
-- MONTHLY REPORTS  (the bill shown on the customer dashboard)
-- ============================================================
create table monthly_reports (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references profiles(id),
  month int not null check (month between 1 and 12),
  year int not null,
  total_bottles_purchased int not null default 0,
  total_empty_bottles_returned int not null default 0,
  total_amount_due numeric not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  report_data jsonb,                  -- line-item breakdown snapshot
  generated_at timestamptz not null default now(),
  email_sent boolean not null default false,
  email_sent_at timestamptz,
  unique (customer_id, month, year)
);

-- ============================================================
-- PAYMENTS  (both in-shop cash and simulated online payments)
-- ============================================================
create table payments (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references profiles(id),
  order_id uuid references orders(id),
  monthly_report_id uuid references monthly_reports(id),
  amount numeric not null,
  method text not null check (method in ('cash_in_shop','online_simulated')),
  status text not null default 'completed' check (status in ('completed','failed')),
  recorded_by uuid references profiles(id),  -- admin, for cash payments
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (order_id is not null or monthly_report_id is not null)
);

-- ============================================================
-- EMAIL LOGS
-- ============================================================
create table email_logs (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references profiles(id),
  type text not null check (type in ('monthly_report','payment_confirmation')),
  reference_id uuid,                  -- monthly_report.id or payment.id
  status text not null check (status in ('sent','failed')),
  sent_at timestamptz not null default now(),
  error_message text
);

-- ============================================================
-- REVENUE VIEW (for admin dashboard)
-- ============================================================
create view revenue_summary as
select
  date_trunc('month', paid_at) as month,
  sum(amount) as total_revenue,
  count(*) as payment_count
from payments
where status = 'completed'
group by 1
order by 1 desc;