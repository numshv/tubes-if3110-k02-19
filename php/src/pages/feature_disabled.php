<?php
$featureData = $_SESSION['feature_disabled'] ?? null;

if (!$featureData) {
    header('Location: /');
    exit;
}

$reason = $featureData['reason'] ?? 'Fitur ini sedang tidak tersedia untuk saat ini.';
$isGlobal = $featureData['is_global'] ?? false;
$feature = $featureData['feature'] ?? 'fitur';

unset($_SESSION['feature_disabled']);
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <title>Fitur Tidak Tersedia - wbdpedia</title>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="/public/css/feature_disabled.css?v=<?php echo time(); ?>">
</head>
<body>
  <div class="container">
    <div class="icon-wrapper">
      <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    </div>
    
    <h1>Fitur Tidak Tersedia</h1>
    
    <p class="reason"><?php echo htmlspecialchars($reason); ?></p>
    
    <?php if ($isGlobal): ?>
    <div class="global-notice">
      <p>Fitur sedang dalam maintenance. Silakan coba lagi nanti.</p>
    </div>
    <?php endif; ?>
      
    <div class="button-group">
      <a href="/" class="btn btn-primary">Kembali ke Beranda</a>
      <button onclick="window.location.reload()" class="btn btn-secondary">Coba Lagi</button>
    </div>
  </div>
</body>
</html>
