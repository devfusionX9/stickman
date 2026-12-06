<?php

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'error' => 'POST required'
    ]);
    exit;
}

$input = file_get_contents('php://input');

if (!$input || strlen($input) > 2 * 1024 * 1024) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Invalid or too large data'
    ]);
    exit;
}

$data = json_decode($input, true);

if (!is_array($data) || !isset($data['keyframes'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'Invalid animation JSON'
    ]);
    exit;
}

$directory = __DIR__ . '/users/id-001';

if (!is_dir($directory)) {
    mkdir($directory, 0755, true);
}

$file = $directory . '/anim1.json';

$json = json_encode(
    $data,
    JSON_PRETTY_PRINT |
    JSON_UNESCAPED_UNICODE |
    JSON_UNESCAPED_SLASHES
);

if (file_put_contents($file, $json, LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Cannot write animation file'
    ]);
    exit;
}

echo json_encode([
    'success' => true,
    'file' => 'users/id-001/anim1.json'
]);
