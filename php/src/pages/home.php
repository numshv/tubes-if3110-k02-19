<?php

?>

<!DOCTYPE html>
<html>
  <head>
    <title>Home</title>
    <link rel="stylesheet" href="../public/css/home.css">
  </head>

  <body>
    <!-- navbar -->

    <div class="home-page">
      <form class="home-header" id="form-filter-search" method="GET" action="/products/filter-search">
        <div class="home-search">
          <input type="text" class="search-bar" id="home-search-bar" placeholder="Cari produk...">
        </div>
        <div class="home-categories">
          <button class="category-button" id="home-category-button">
            <span>Kategori</span>
            <span>▼</span>
          </button>
          <div class="category-dropdown" id="home-category-dropdown">

          </div>
        </div>
        <div class="home-price">
          <input type="number" class="price-input" id="min-price" placeholder="Harga Min">
          <span> - </span>
          <input type="number" class="price-input" id="max-price" placeholder="Harga Max">
        </div>
      </form>
      <div class="home-body">
        <div class="products-grid" id="home-products-grid">

        </div>

        <div class="pagination" id="home-pagination">

        </div>
      </div>
    </div>

    <script src="../public/js/home.js"></script>
  </body>
</html>