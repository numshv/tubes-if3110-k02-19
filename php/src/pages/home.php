<?php

// Test sessionn
if (!isset($_SESSION['test'])) {
  $_SESSION['test'] = 'Session is working!';
  echo '<p>Session created</p>';
} else {
  echo '<p>' . $_SESSION['test'] . '</p>';
}

echo '<p>Session ID: ' . session_id() . '</p>';
echo '<p>Session Data:</p>';
echo '<p>' . $_SESSION['user_name'] . '</p>';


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
      <div class="home-header">
        <div class="home-search">
          <input type="text" class="search-bar" id="home-search-bar" placeholder="Cari produk...">
        </div>
        <div class="home-categories">
          <button class="category-button" id="categoryButton">
            <span>Kategori</span>
            <span>▼</span>
          </button>
          <div class="category-dropdown" id="categoryDropdown">             

          </div>
        </div>
        <div class="home-price">
          <input type="number" class="price-input" id="min-price" placeholder="Harga Min">
          <span> - </span>
          <input type="number" class="price-input" id="max-price" placeholder="Harga Max">
        </div>
      </div>
      <div class="home-body">
        <div class="products-grid" id="productsGrid">

        </div>

        <div class="pagination" id="pagination">

        </div>
      </div>
    </div>
  </body>
</html>