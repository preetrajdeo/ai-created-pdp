# WooCommerce AI Descriptions Plugin - Implementation Guide

This guide explains how to convert the standalone app into a WooCommerce plugin that integrates directly into the product edit page.

## Plugin Structure

```
woocommerce-ai-descriptions/
├── woocommerce-ai-descriptions.php (main plugin file - CREATED)
├── includes/
│   ├── class-admin.php (adds meta boxes to product page)
│   ├── class-ajax.php (handles AJAX requests)
│   └── class-openai.php (OpenAI API integration)
├── assets/
│   ├── js/
│   │   └── admin.js (frontend JavaScript)
│   └── css/
│       └── admin.css (styling)
└── README.md
```

## What The Plugin Does

### User Experience:
1. Admin edits a WooCommerce product
2. Sees a new meta box: "AI Description Generator"
3. Enters:
   - Basic product info (textarea)
   - Headline inspiration URL (optional)
   - Bullets inspiration URL (optional)
   - Description inspiration URL (optional)
   - Meta inspiration URL (optional)
   - Checkboxes for what to generate
4. Clicks "Generate with AI" button
5. AI generates content and auto-fills the WooCommerce fields:
   - Product title (if headline selected)
   - Product description (if description/bullets selected)
   - Short description (if meta selected)

## Key Files to Create

### 1. `/includes/class-admin.php`

This adds the meta box to the product edit page.

**Key Functions:**
- `add_meta_box()` - Adds "AI Description Generator" box
- `render_meta_box()` - HTML form with:
  - Textarea for basic product info
  - 4 URL inputs for inspiration links
  - 4 checkboxes (headline, bullets, description, meta)
  - "Generate with AI" button
- `enqueue_scripts()` - Loads JS/CSS files

### 2. `/includes/class-ajax.php`

Handles the AJAX request when user clicks "Generate with AI"

**Key Functions:**
- `handle_generate_request()` - AJAX endpoint
- Receives: product info, inspiration URLs, checkboxes
- Calls OpenAI class to generate content
- Returns: JSON with generated content

### 3. `/includes/class-openai.php`

Reuses logic from `server.js` but in PHP

**Key Functions:**
- `fetch_inspiration_content($url)` - Fetches URL content
- `enhance_description($title, $description, $options)` - Calls OpenAI API
- Same logic as Node.js version but using WordPress HTTP API

### 4. `/assets/js/admin.js`

Frontend JavaScript for the meta box

**Key Functions:**
- Listens for "Generate with AI" button click
- Collects form data (text, URLs, checkboxes)
- Makes AJAX request to WordPress
- On success, auto-fills WooCommerce fields:
  ```javascript
  // Fill product title
  $('#title').val(response.headline);

  // Fill product description (with bullets)
  if (window.tinymce) {
    tinymce.get('content').setContent(response.description + bullets);
  }

  // Fill short description
  if (window.tinymce) {
    tinymce.get('excerpt').setContent(response.metaDescription);
  }
  ```

## Installation Steps

1. **Copy plugin to WordPress:**
   ```bash
   cp -r woocommerce-ai-descriptions /path/to/wordpress/wp-content/plugins/
   ```

2. **Add OpenAI API Key:**
   - Go to WordPress Admin > Settings > General
   - Add new field for OpenAI API key
   - Or hardcode it in `/includes/class-openai.php` (not recommended for production)

3. **Activate plugin:**
   - Go to WordPress Admin > Plugins
   - Find "WooCommerce AI Product Descriptions"
   - Click "Activate"

4. **Test it:**
   - Go to Products > Add New (or edit existing)
   - Scroll down to "AI Description Generator" meta box
   - Enter product info and inspiration URLs
   - Click "Generate with AI"
   - Watch as WooCommerce fields auto-fill!

## Advantages Over Standalone App

1. **Integrated workflow** - No CSV import/export needed
2. **Per-product control** - Generate descriptions one at a time
3. **Real-time preview** - See results immediately in WooCommerce
4. **No external dependencies** - All within WordPress
5. **Better UX** - Users stay in familiar WooCommerce interface

## OpenAI API Integration (PHP Version)

```php
// In class-openai.php
function enhance_description($title, $basic_description, $options) {
    $api_key = get_option('wc_ai_desc_openai_key');

    // Fetch inspiration content for each element
    $headline_inspiration = '';
    if ($options['generate_headline'] && !empty($options['headline_inspiration_url'])) {
        $content = $this->fetch_inspiration_content($options['headline_inspiration_url']);
        if ($content) {
            $headline_inspiration = "\n   Style reference for headline: " . substr($content, 0, 500);
        }
    }

    // ... same for bullets, description, meta

    // Build prompt
    $prompt = "You are a professional e-commerce copywriter...";

    // Call OpenAI API using WordPress HTTP API
    $response = wp_remote_post('https://api.openai.com/v1/chat/completions', [
        'headers' => [
            'Authorization' => 'Bearer ' . $api_key,
            'Content-Type' => 'application/json',
        ],
        'body' => json_encode([
            'model' => 'gpt-4o-mini',
            'messages' => [
                ['role' => 'user', 'content' => $prompt]
            ],
            'response_format' => ['type' => 'json_object'],
            'temperature' => 0.7
        ]),
        'timeout' => 60
    ]);

    // Parse and return
    $body = json_decode(wp_remote_retrieve_body($response), true);
    return json_decode($body['choices'][0]['message']['content'], true);
}
```

## Next Steps

To complete this plugin, you need to create 4 more files:

1. `includes/class-admin.php` - Meta box HTML and hooks
2. `includes/class-ajax.php` - AJAX handler
3. `includes/class-openai.php` - OpenAI integration (PHP version of server.js)
4. `assets/js/admin.js` - Frontend JavaScript

Would you like me to create these files for you? This would give you a fully functional WooCommerce plugin that replaces the standalone CSV-based app with an integrated solution.

## Comparison

| Feature | Standalone App | WooCommerce Plugin |
|---------|---------------|-------------------|
| Workflow | CSV upload → Download → Manual copy | Click button → Auto-fill |
| Bulk operations | ✅ Yes (100s at once) | ❌ No (one at a time) |
| Integration | Separate tool | Native to WooCommerce |
| User experience | Multi-step process | Single click |
| Setup | Node.js server | WordPress plugin |
| Best for | Bulk imports | Individual products |

You could even have **both**: Use the standalone app for bulk operations, and the plugin for individual product editing!
