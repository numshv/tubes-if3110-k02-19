# Milestone 1 Tugas Besar IF3110 Pengembangan Aplikasi Web
> Kelompok 19 K2

<br/>

## Deskripsi Program
**Nimonspedia** adalah aplikasi web e-commerce sederhana yang memungkinkan para *buyer* dan *seller* untuk melakukan transaksi jual-beli di dunia Nimons. Aplikasi ini dibuat menggunakan HTML, CSS, dan JavaScript murni di sisi *client*, serta PHP murni di sisi *server*. Data disimpan menggunakan basis data relasional (in this case, kami menggunakan PostgreSQL). 

<br/>

## Daftar Requirement

| No | Requirement | Keterangan |
|----|--------------|------------|
| 1 | **Client-side** | Menggunakan HTML, CSS, dan JavaScript murni tanpa framework. |
| 2 | **Server-side** | Menggunakan PHP murni tanpa framework. |
| 3 | **Database** | Menggunakan MySQL, MariaDB, atau PostgreSQL. Tidak boleh menyimpan file biner di database. |
| 4 | **AJAX dan Form Handling** | Wajib menggunakan AJAX minimal tiga kali dan form handling minimal tiga kali. |
| 5 | **Autentikasi** | Menggunakan session PHP, tidak boleh menyimpan data user di parameter URL. |
| 6 | **Keamanan** | Password wajib di-hash dan validasi input dilakukan di client-side dan server-side. |
| 7 | **Pagination** | Dilakukan secara server-side (minimal di halaman Product Discovery dan Order Management). |
| 8 | **Rich Text Editor** | Menggunakan Quill.js. |
| 9 | **Error Handling** | Menampilkan notifikasi. |
| 10 | **Responsivitas** | Minimal untuk ukuran 1280×768 dan 400×800. |
| 11 | **Docker** | Aplikasi dapat dijalankan penuh menggunakan Docker Compose. |
| 12 | **Bonus** | Yang dikerjakan adalah responsive penuh, UI/UX seperti Tokopedia, Data Export, dan skor Google Lighthouse tinggi. |
<br/>

## Getting Started
1. Pastikan Anda sudah memiliki Docker pada perangkat Anda
2. Clone repository ini:
 ```bash
 git clone <repository_url>
 cd <repository_folder>
```
3. Jalankan perintah berikut:
``` bash
docker compose up -d --build
```
Lalu aplikasi akan berjalan di `http://localhost:8000`

<br/>

## Tangkapan Layar Aplikasi

| Halaman            | Screenshot                                             |
| ------------------ | ------------------------------------------------------ |
| Login              | ![Login Page](./images/login.png)                      |
| Register Buyer           | ![Buyer Register Page](./images/regbuyer.png)                |
| Register Seller         | ![Seller Register Page](./images/regseller.png)                |
| Product Discovery  | ![Home Page](./images/home.png)                        |
| Detail Produk      | ![Product Detail](./images/productdet.png)         |
| Detail Toko      | ![Store Detail](./images/storedet.png)         |
| Shopping Cart      | ![Cart Page](./images/cart.png)                        |
| Checkout           | ![Checkout Page](./images/checkout.png)                |
| Order History      | ![Order History](./images/history.png)           |
| Profile            | ![Profile Page](./images/profile.png)                  |
| Topup            | ![Topup Page](./images/topup.png)                  |
| Dashboard Seller   | ![Dashboard Seller](./images/sellerdash.png)                   |
| Product Management | ![Product Management](./images/sellerproduct.png) |
| Order Management   | ![Order Management](./images/sellerorder.png)     |
| Edit/Add Product   | ![Edit Add Product](./images/editproduct.png)     |

<br/>

## Hasil Testing Google Lighthouse
| Page         | Sebelum | Sesudah | Perubahan                                         |
| -------------- | ------- | ------- | ------------------------------------------------- |
| Login    | ![Login Page](./images/b-Login.png)      | -      | -                |
| Register  | ![Register Page](./images/b-Register.png)      | -      | -                |
| Product Discovery  | ![Product Discovery Page](./images/b-ProductDiscoveryGuest.png)      | -    | -              |
| Detail Produk  | ![Product Detail Page](./images/b-ProductDetail.png)      | -   | -               |
| Detail Toko  | ![Store Detail Page](./images/b-StoreDetail.png)      | -   | -               |
| Shopping Cart  | ![Shopping Cart Page](./images/b-Cart.png)      | ![Login Page](./images/a-Cart.png)       | Penambahan atribut aria                 |
| Checkout  | ![Checkout Page](./images/b-Checkout.png)      | -      | -                 |
| Order History  | ![History Page](./images/b-History.png)      | -      | -              |
| Profile  | ![Profil Page](./images/b-Profil.png)      | -   | -               |
| Dashboard Seller  | ![Dashboard Seller Page](./images/b-SellerDashboard.png)      | -      | -               |
| Product Management  | ![Product Management Page](./images/b-SellerProducts.png)      | -     | -             |
| Add Product  | ![Add Product Page](./images/b-AddProduct.png)      | -    | -              |
| Edit Product  | ![Edit Product Page](./images/b-EditProduct.png)      | -     | -      |
| Order Management  | ![Order Management Page](./images/b-SellerOrders.png)      |    -   | -            |

<br/>

## Pembagian Tugas

Pembagian dilakukan secara per page. Setiap orang mengerjakan client side sekaligus server side page tersebut.

| NIM      | Nama         | Tugas                                                     |
| -------- | ------------ | --------------------------------------------------------- |
| 13523058 | Noumisyifa Nabila Nareswari   | Product Detail, Store Detail, Cart, Checkout, Components (seperti Navbar, Toast, Topup, etc.)                       |
| 13523112 | Aria Judhistira   | Baseline web, Auth (Login and Register Page), Product Discovery, Order History, Profile                        |
| 13523118 | Farrel Athalla Putra | Seluruh bagian seller                                 |
