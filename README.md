# AI Product Description Generator - POC

A simple proof-of-concept that generates AI-powered product descriptions from CSV files using OpenAI's GPT-4.

## What This Does

Upload a CSV file with basic product info (title, price, description) and:
- Generate AI-powered product descriptions using GPT-4
- Catchy, benefit-focused headlines
- 3-5 compelling bullet points
- Detailed 2-3 paragraph descriptions
- SEO-optimized meta descriptions
- **NEW:** Optionally publish directly to your WooCommerce Store!

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Get OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy it

### 3. Configure Environment

```bash
cp .env.example .env
```

Then edit `.env` and add your OpenAI API key:
```
OPENAI_API_KEY=sk-your-actual-key-here
PORT=3000
```

### 4. Start the Server

```bash
node server.js
```

You should see:
```
🚀 Server running on http://localhost:3000
📝 Open http://localhost:3000 to get started
```

### 5. Test It

1. Open http://localhost:3000 in your browser
2. Upload the included `sample-products.csv` (or create your own)
3. **(Optional)** Check "Publish directly to WooCommerce Store" if you've configured WooCommerce API credentials
4. Click "Generate AI Descriptions"
5. Wait ~30 seconds while AI processes your products
6. Review the generated descriptions (and WooCommerce publish status if enabled)

## CSV Format

Your CSV must have these columns: `title`, `price`, `description`

Example:
```csv
title,price,description
Lavender Candle,24.99,Hand-poured soy candle
Organic Face Cream,39.99,Natural moisturizer
```

## What's Generated

For each product, the AI creates:

1. **Headline** (max 70 chars) - Catchy, benefit-focused
2. **Bullets** (3-5 points) - Key features and benefits
3. **Description** (~150 words) - Detailed 2-3 paragraphs
4. **Meta Description** (max 160 chars) - SEO optimized

## WooCommerce Integration (Optional)

To publish products directly to your WooCommerce store, you need to set up WooCommerce REST API credentials:

### Getting WooCommerce API Credentials:

1. **Log in to your WordPress/WooCommerce admin panel**
2. **Navigate to**: WooCommerce > Settings > Advanced > REST API
3. **Click "Add Key"**
4. **Configure the key:**
   - Description: "AI Product Generator"
   - User: Select your admin user
   - Permissions: Read/Write
5. **Click "Generate API Key"**
6. **Copy these values** into your `.env` file:
   - `WC_STORE_URL` - Your store URL (e.g., https://yourstore.com)
   - `WC_CONSUMER_KEY` - Consumer key (starts with `ck_`)
   - `WC_CONSUMER_SECRET` - Consumer secret (starts with `cs_`)

**Important:** Keep your Consumer Key and Secret secure! Don't commit them to Git.

### How it Works:

1. Check the "Publish directly to WooCommerce Store" checkbox
2. Click "Generate AI Descriptions"
3. The app will:
   - Generate AI descriptions for each product
   - Create each product in your WooCommerce store
   - Show success/error status for each product
4. Go to your WooCommerce Products page to see the new products!

**Note:** Without WooCommerce credentials, you can still generate descriptions - you just can't auto-publish them.

## Cost Estimate

Using GPT-4o-mini:
- ~$0.01 per product
- 100 products = ~$1.00
- Very affordable for testing

## Next Steps (Future Enhancements)

The POC now includes basic WooCommerce integration! To make it production-ready, you'd add:

1. ~~**WooCommerce Integration**~~ ✓ Basic integration complete!
2. **Brand Voice** - Extract brand style from existing products
3. **Templates** - Multiple description styles
4. **Bulk Operations** - Process hundreds of products efficiently with batching
5. **User Auth** - Multi-tenant support for multiple stores
6. **Error Handling** - Better validation, retries, and error recovery
7. **Database** - Store results and processing history
8. **Product Images** - Support for image uploads and AI image descriptions
9. **A/B Testing** - Generate multiple variations and track performance
10. **Multi-Platform** - Support for Shopify, BigCommerce, etc.

## Files

- `server.js` - Express backend with OpenAI integration
- `public/index.html` - Simple web UI
- `sample-products.csv` - Example data for testing
- `.env.example` - Configuration template

## Tech Stack

- **Backend**: Node.js + Express
- **AI**: OpenAI GPT-4o-mini
- **Frontend**: Vanilla HTML/CSS/JS (no framework needed for POC)
- **File Upload**: Multer
- **CSV Parsing**: csv-parser

## Troubleshooting

**"OpenAI Error"**
- Check your API key in `.env`
- Verify you have credits in your OpenAI account

**"Port 3000 is already in use"**
- Change `PORT=3001` in `.env`
- Or kill the process using port 3000

**CSV not parsing**
- Ensure first row has: `title,price,description`
- Check for proper CSV formatting (commas, quotes)

## Questions?

This is a POC to validate the concept. Once you confirm it works and generates good descriptions, we can discuss adding additional features and multi-platform support.

For detailed WooCommerce setup instructions, see `WOOCOMMERCE_SETUP.md`.
