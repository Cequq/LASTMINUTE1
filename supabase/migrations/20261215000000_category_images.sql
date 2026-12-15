-- Ангилал бүрт зураг (админ оруулж, сольж болно). Зураг Storage-ийн images/categories/ хавтаст хадгалагдана.
alter table public.categories add column if not exists image_url text;
comment on column public.categories.image_url is 'Ангиллын хавтасны зураг (Supabase Storage-ийн нийтийн URL)';
