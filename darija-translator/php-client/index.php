<?php
/**
 * PHP Client for the Darija Translator REST Service
 *
 * CONCEPTS:
 * ─────────────────────────────────────────────────────────────
 * REST Client in PHP:
 *   PHP's cURL library is the standard way to make HTTP requests
 *   to external REST APIs. We set the method, headers, and body,
 *   then execute the request.
 *
 * Basic Authentication in PHP:
 *   CURLOPT_USERPWD sets the username:password pair.
 *   cURL automatically encodes it as Base64 in the Authorization header.
 *
 * This is a "service consumer" — our PHP app USES the REST service
 * rather than providing one. This demonstrates the client-side of SOA.
 * ─────────────────────────────────────────────────────────────
 */

// ─── Configuration ──────────────────────────────────────────────────────────
define('REST_URL',  'http://localhost:8080/darija-translator/api/translate');
define('HEALTH_URL','http://localhost:8080/darija-translator/api/translate/health');
define('USERNAME',  'translator');
define('PASSWORD',  'pass123');
// ────────────────────────────────────────────────────────────────────────────

/**
 * Calls the translation REST endpoint.
 *
 * @param string $text       Text to translate
 * @param string $sourceLang Source language
 * @return array             ['success' => bool, 'data' => ..., 'error' => ...]
 */
function translateText(string $text, string $sourceLang = 'English'): array {
    $requestBody = json_encode([
        'text'       => $text,
        'sourceLang' => $sourceLang
    ]);

    $ch = curl_init(REST_URL);

    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $requestBody,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Accept: application/json',
        ],
        // Basic Authentication — cURL encodes as "Basic base64(user:pass)"
        CURLOPT_USERPWD        => USERNAME . ':' . PASSWORD,
        CURLOPT_TIMEOUT        => 30,
        // For development with self-signed certs (disable in production)
        CURLOPT_SSL_VERIFYPEER => false,
    ]);

    $responseBody = curl_exec($ch);
    $httpCode     = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError    = curl_error($ch);
    curl_close($ch);

    if ($curlError) {
        return ['success' => false, 'error' => 'Connection error: ' . $curlError];
    }

    $data = json_decode($responseBody, true);

    if ($httpCode >= 200 && $httpCode < 300) {
        return ['success' => true, 'data' => $data];
    } else {
        $errorMsg = $data['error'] ?? "HTTP $httpCode: $responseBody";
        return ['success' => false, 'error' => $errorMsg];
    }
}

/**
 * Checks if the REST service is up.
 */
function checkHealth(): bool {
    $ch = curl_init(HEALTH_URL);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 5,
    ]);
    curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $code === 200;
}

// ─── Handle Form Submission ───────────────────────────────────────────────────
$result     = null;
$inputText  = '';
$sourceLang = 'English';
$error      = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['text'])) {
    $inputText  = trim($_POST['text']);
    $sourceLang = $_POST['sourceLang'] ?? 'English';

    if (empty($inputText)) {
        $error = 'Please enter text to translate.';
    } else {
        $result = translateText($inputText, $sourceLang);
        if (!$result['success']) {
            $error = $result['error'];
        }
    }
}

$serviceUp = checkHealth();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Darija Translator — PHP Client</title>
    <style>
        body { font-family: 'Segoe UI', sans-serif; max-width: 700px; margin: 40px auto; padding: 20px; background: #f7fafc; color: #2d3748; }
        h1 { color: #2b6cb0; margin-bottom: 4px; }
        .status { font-size: 13px; margin-bottom: 24px; }
        .status .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }
        .up { color: #276749; } .up .dot { background: #48bb78; }
        .down { color: #c53030; } .down .dot { background: #fc8181; }
        label { font-size: 13px; font-weight: 600; color: #4a5568; display: block; margin-bottom: 4px; }
        textarea, select { width: 100%; padding: 10px 12px; border: 1.5px solid #cbd5e0; border-radius: 8px; font-size: 14px; background: white; margin-bottom: 12px; }
        textarea { min-height: 100px; resize: vertical; }
        button { background: #2b6cb0; color: white; border: none; padding: 11px 28px; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: 600; }
        button:hover { background: #2c5282; }
        .result { background: white; border: 2px solid #bee3f8; border-radius: 10px; padding: 20px; margin-top: 24px; }
        .result h3 { color: #2b6cb0; margin-bottom: 8px; }
        .translated { font-size: 20px; line-height: 1.7; direction: auto; }
        .meta { font-size: 12px; color: #a0aec0; margin-top: 12px; }
        .error-box { background: #fff5f5; border: 1.5px solid #fed7d7; border-radius: 8px; padding: 14px; color: #c53030; margin-top: 16px; }
    </style>
</head>
<body>

<h1>🇲🇦 Darija Translator</h1>
<p class="status <?= $serviceUp ? 'up' : 'down' ?>">
    <span class="dot"></span>
    REST Service: <?= $serviceUp ? 'Online' : 'Offline — start your WildFly/Payara server' ?>
</p>

<form method="POST" action="">
    <label for="text">Text to translate</label>
    <textarea id="text" name="text" placeholder="Enter English text here..."><?= htmlspecialchars($inputText) ?></textarea>

    <label for="sourceLang">Source language</label>
    <select id="sourceLang" name="sourceLang">
        <option value="English"  <?= $sourceLang === 'English'  ? 'selected' : '' ?>>English</option>
        <option value="French"   <?= $sourceLang === 'French'   ? 'selected' : '' ?>>French</option>
        <option value="Spanish"  <?= $sourceLang === 'Spanish'  ? 'selected' : '' ?>>Spanish</option>
        <option value="Arabic"   <?= $sourceLang === 'Arabic'   ? 'selected' : '' ?>>Arabic (MSA)</option>
    </select>

    <button type="submit">Translate to Darija</button>
</form>

<?php if ($error): ?>
<div class="error-box">⚠ <?= htmlspecialchars($error) ?></div>
<?php endif; ?>

<?php if ($result && $result['success']): ?>
<div class="result">
    <h3>Translation</h3>
    <div class="translated"><?= htmlspecialchars($result['data']['translatedText']) ?></div>
    <div class="meta">
        <strong>Original:</strong> <?= htmlspecialchars($result['data']['originalText']) ?><br>
        <strong>From:</strong> <?= htmlspecialchars($result['data']['sourceLang']) ?>
        → <strong><?= htmlspecialchars($result['data']['targetLang']) ?></strong><br>
        <strong>Time:</strong> <?= $result['data']['processingTimeMs'] ?>ms
    </div>
</div>
<?php endif; ?>

</body>
</html>
