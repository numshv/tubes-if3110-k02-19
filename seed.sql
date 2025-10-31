INSERT INTO category (name) VALUES
('Elektronik'),
('Fashion'),
('Rumah Tangga'),
('Mainan & Hobi');


INSERT INTO product (store_id, product_name, description, price, stock, created_at, updated_at) VALUES
(
    1, -- Assumed store_id for Toko Elektronik Cepat
    'Lampu Meja LED Super Terang',
    '<p>Lampu meja LED hemat energi dengan 3 tingkat kecerahan.</p><ul><li>Desain modern</li><li>Fleksibel</li></ul>',
    150000,
    1, -- Stok hanya 1
    NOW(),
    NOW()
);

INSERT INTO product (store_id, product_name, description, price, stock, created_at, updated_at) VALUES
(
    1, -- Assumed store_id for Toko Elektronik Cepat
    'Mouse Wireless Ergonomis',
    'Mouse wireless nyaman digenggam, cocok untuk kerja lama. Baterai tahan hingga 1 bulan.', -- Plain text
    85000,
    50,
    NOW(),
    NOW()
);

INSERT INTO product (store_id, product_name, description, price, stock, created_at, updated_at) VALUES
(
    2, -- Assumed store_id for Gudang Fashion Keren
    'Kaos Polos Katun Premium',
    '<h1>Kaos Nyaman</h1><p>Bahan katun combed 30s, adem dan lembut.</p>',
    55000,
    200,
    NOW(),
    NOW()
);

INSERT INTO product (store_id, product_name, description, price, stock, created_at, updated_at) VALUES
(
    2, -- Assumed store_id for Gudang Fashion Keren
    'Topi Baseball Casual',
    '<p>Topi baseball <i>simple</i> untuk gaya sehari-hari.</p>',
    40000,
    150,
    NOW(),
    NOW()
);

INSERT INTO category_item (product_id, category_id) VALUES (1, 1), (1, 3);
INSERT INTO category_item (product_id, category_id) VALUES (2, 1);
INSERT INTO category_item (product_id, category_id) VALUES (3, 2);
INSERT INTO category_item (product_id, category_id) VALUES (4, 2);