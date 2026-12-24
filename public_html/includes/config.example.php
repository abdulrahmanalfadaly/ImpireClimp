<?php
// Template only. Copy this file to config.local.php and put the real values there.
// Never put real values in this file, because it goes to GitHub.
define('DB_HOST', 'localhost');
define('DB_NAME', 'game_db');
define('DB_USER', 'root');
define('DB_PASS', '');

// Opens migrate.php (migrate.php?key=...).
define('ADMIN_KEY', '');

// Only used to create the first admin account when the database has none.
define('DEFAULT_ADMIN_USERNAME', 'admin');
define('DEFAULT_ADMIN_PASSWORD', '');
