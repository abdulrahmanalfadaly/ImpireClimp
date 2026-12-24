<?php
// Secrets and database credentials live in config.local.php, which Git ignores.
// On a new computer or server, copy config.example.php to config.local.php and fill it in.
$localConfig = __DIR__ . '/config.local.php';

if (!is_file($localConfig)) {
    http_response_code(500);
    exit('Setup needed: copy includes/config.example.php to includes/config.local.php and fill it in.');
}

require_once $localConfig;

if (ADMIN_KEY === '' || DEFAULT_ADMIN_PASSWORD === '') {
    http_response_code(500);
    exit('Setup needed: set ADMIN_KEY and DEFAULT_ADMIN_PASSWORD in includes/config.local.php.');
}

define('ADMIN_VERIFY_TTL', 1800);
define('APP_NAME', 'Empire Climb');
define('DEFAULT_ADMIN_ROLE', 'admin');
