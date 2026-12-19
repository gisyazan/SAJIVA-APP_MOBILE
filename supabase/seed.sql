-- SAJIVA | seed kategori awal (sesuaikan dengan Figma)
insert into public.categories (name, slug) values
  ('Makanan Berat',  'makanan-berat'),
  ('Jajanan',        'jajanan'),
  ('Minuman',        'minuman'),
  ('Kue & Roti',     'kue-roti'),
  ('Sarapan',        'sarapan'),
  ('Dessert',        'dessert'),
  ('Vegetarian',     'vegetarian')
on conflict (slug) do nothing;
