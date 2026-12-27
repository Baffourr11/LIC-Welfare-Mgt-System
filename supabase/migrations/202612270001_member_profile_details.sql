alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists gender text,
  add column if not exists marital_status text,
  add column if not exists occupation text,
  add column if not exists house_number text,
  add column if not exists residential_address text,
  add column if not exists digital_address text,
  add column if not exists hometown text,
  add column if not exists nationality text,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text;
