-- Legal Bill Book — Supabase Schema
-- Run this in your Supabase SQL Editor

-- 1. Profiles (extends Supabase Auth)
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  role text DEFAULT 'viewer' CHECK (role IN ('admin','accounts','viewer')),
  created_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2. Bill number sequences (per currency, resets each year)
CREATE TABLE sequences (
  name text NOT NULL,
  year int NOT NULL,
  last_val int NOT NULL DEFAULT 0,
  PRIMARY KEY (name, year)
);

CREATE OR REPLACE FUNCTION next_seq(seq_name text, seq_year int)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v int;
BEGIN
  INSERT INTO sequences(name, year, last_val) VALUES (seq_name, seq_year, 1)
  ON CONFLICT (name, year) DO UPDATE SET last_val = sequences.last_val + 1
  RETURNING last_val INTO v;
  RETURN v;
END;
$$;

-- 3. Bills
CREATE TABLE bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no text NOT NULL,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  client_name text NOT NULL,
  file_number text,
  subject text,
  currency text NOT NULL DEFAULT 'ZMW' CHECK (currency IN ('ZMW','USD')),
  total_bill numeric(15,2) NOT NULL DEFAULT 0,
  tax_value numeric(15,2) NOT NULL DEFAULT 0,
  vat numeric(15,2) GENERATED ALWAYS AS (ROUND(tax_value * 0.16, 2)) STORED,
  disbursement numeric(15,2) NOT NULL DEFAULT 0,
  withholding_tax numeric(15,2) GENERATED ALWAYS AS (ROUND(tax_value * 0.15, 2)) STORED,
  amount_paid numeric(15,2) NOT NULL DEFAULT 0,
  balance numeric(15,2) GENERATED ALWAYS AS (ROUND(tax_value - amount_paid, 2)) STORED,
  status text DEFAULT 'Unpaid' CHECK (status IN ('Fully Paid','Partially Paid','Unpaid')),
  deleted_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. Payments
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  amount_paid numeric(15,2) NOT NULL,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Atomic: adds delta to bill.amount_paid and recalculates status
CREATE OR REPLACE FUNCTION add_payment_to_bill(p_bill_id uuid, p_delta numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_paid numeric; v_tax numeric; v_status text;
BEGIN
  UPDATE bills SET amount_paid = amount_paid + p_delta
  WHERE id = p_bill_id
  RETURNING amount_paid, tax_value INTO v_paid, v_tax;

  v_status := CASE
    WHEN v_paid <= 0      THEN 'Unpaid'
    WHEN v_paid >= v_tax  THEN 'Fully Paid'
    ELSE                       'Partially Paid'
  END;

  UPDATE bills SET status = v_status, updated_at = now() WHERE id = p_bill_id;
END;
$$;

-- ======== ROW LEVEL SECURITY ========

ALTER TABLE profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills     ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments  ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read
CREATE POLICY "read_profiles"  ON profiles  FOR SELECT TO authenticated USING (true);
CREATE POLICY "read_sequences" ON sequences FOR SELECT TO authenticated USING (true);
CREATE POLICY "read_bills"     ON bills     FOR SELECT TO authenticated USING (deleted_at IS NULL);
CREATE POLICY "read_payments"  ON payments  FOR SELECT TO authenticated USING (true);

-- Accounts + Admin can insert bills and payments
CREATE POLICY "insert_bills" ON bills FOR INSERT TO authenticated
  WITH CHECK ((SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','accounts'));
CREATE POLICY "update_bills" ON bills FOR UPDATE TO authenticated
  USING ((SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','accounts'));
CREATE POLICY "insert_payments" ON payments FOR INSERT TO authenticated
  WITH CHECK ((SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','accounts'));

-- Admin only: soft-delete (update deleted_at) and profile management
CREATE POLICY "admin_profiles" ON profiles FOR UPDATE TO authenticated
  USING ((SELECT role FROM profiles WHERE id = auth.uid()) = 'admin');
