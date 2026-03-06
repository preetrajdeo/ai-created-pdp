# WooCommerce Integration Setup Guide

This guide will help you connect your WooCommerce store to the AI Product Description Generator.

## Prerequisites

- A WordPress site with WooCommerce installed and activated
- Admin access to your WordPress/WooCommerce dashboard
- WooCommerce store with products enabled
- HTTPS enabled on your site (required for REST API)

## Step 1: Enable WooCommerce REST API

WooCommerce REST API is enabled by default in modern versions, but let's verify:

1. Log in to your WordPress admin panel
2. Go to **WooCommerce > Settings**
3. Click the **Advanced** tab
4. Click **REST API** sub-tab
5. You should see the REST API section - this means it's enabled!

## Step 2: Generate API Keys

1. On the REST API page, click **Add Key**
2. Fill in the details:
   - **Description**: "AI Product Description Generator" (or any name you prefer)
   - **User**: Select your admin user account
   - **Permissions**: Select **Read/Write**
3. Click **Generate API Key**

## Step 3: Copy Your Credentials

After generating, you'll see a screen with your credentials. **This is the only time you'll see the Consumer Secret!**

Copy these three values:

1. **Consumer Key** - Starts with `ck_` (e.g., `ck_1234567890abcdef1234567890abcdef12345678`)
2. **Consumer Secret** - Starts with `cs_` (e.g., `cs_1234567890abcdef1234567890abcdef12345678`)
3. **Your Store URL** - Your WordPress site URL (e.g., `https://yourstore.com`)

**IMPORTANT:** Save these somewhere safe! You won't be able to see the Consumer Secret again.

## Step 4: Add Credentials to .env File

Open `/Users/preetrajdeo/Desktop/ai-created-pdp/.env` and update these lines:

```bash
WC_STORE_URL=https://yourstore.com
WC_CONSUMER_KEY=ck_your_actual_consumer_key_here
WC_CONSUMER_SECRET=cs_your_actual_consumer_secret_here
```

**Important Notes:**
- Remove the trailing slash from your store URL (use `https://yourstore.com`, not `https://yourstore.com/`)
- Don't add quotes around the values
- Make sure there are no extra spaces
- Your store MUST use HTTPS (not HTTP)

## Step 5: Verify Your WordPress Permalinks

WooCommerce REST API requires pretty permalinks to work:

1. Go to **Settings > Permalinks** in WordPress admin
2. Make sure you're NOT using "Plain" permalinks
3. Any other option (Post name, Day and name, etc.) will work
4. If you changed it, click **Save Changes**

## Step 6: Restart the Server

If the server is already running, restart it:

```bash
# Stop the server (Ctrl+C in the terminal)
# Then restart:
node server.js
```

## Step 7: Test It!

1. Go to http://localhost:3000
2. Upload a CSV file with products
3. **Check the box** "Publish directly to WooCommerce Store"
4. Click "Generate AI Descriptions"
5. Wait for processing
6. You should see green "✓ Published to WooCommerce Store" badges
7. Go to **WooCommerce > Products** in your WordPress admin to see the new products!

## What Products Are Created?

The app creates products in WooCommerce with:

- **Name**: From CSV `title` column
- **Regular Price**: From CSV `price` column
- **Description**: AI-generated description + bullet points
- **Short Description**: AI-generated meta description
- **Status**: Published (live in store)
- **Type**: Simple product
- **Stock Management**: Disabled (you can enable it manually later)

## Troubleshooting

### "WooCommerce API credentials not configured"
- Make sure all three values are in `.env` (WC_STORE_URL, WC_CONSUMER_KEY, WC_CONSUMER_SECRET)
- Check there are no extra spaces or quotes around the values
- Restart the server after editing `.env`

### "401 Unauthorized" or "403 Forbidden"
- Verify your Consumer Key and Secret are correct
- Make sure you copied them completely (they're very long!)
- Check that the API key permissions are set to "Read/Write"
- Verify you're using the correct user (admin user)

### "404 Not Found" or "REST API not available"
- Make sure your store URL is correct and uses HTTPS
- Remove any trailing slashes from the store URL
- Verify WooCommerce is installed and activated
- Check that permalinks are NOT set to "Plain"

### "SSL certificate problem" or "certificate verify failed"
- Your site might not have a valid SSL certificate
- For local development, you might need to allow insecure connections (not recommended for production)
- Make sure your site uses HTTPS, not HTTP

### Products created but description is wrong
- The AI uses the CSV `description` column as context
- Provide better product information in the CSV for better AI descriptions
- Check the `title` and `description` fields in your CSV

### Connection timeout
- Your server might be slow to respond
- Check that your WordPress site is accessible
- Verify there are no firewall rules blocking the connection

## Testing Without WooCommerce

Don't have a WooCommerce store yet? No problem!

- Just leave the checkbox **unchecked**
- The app will generate AI descriptions without publishing
- You can review the descriptions and manually copy them to any platform

## Security Best Practices

- **Never commit your .env file to Git!** (It's already in .gitignore)
- Keep your Consumer Key and Secret confidential - treat them like passwords
- If you accidentally expose your credentials, revoke them immediately and create new ones
- Use Read/Write permissions only for this app - don't use Read/Write for public-facing apps
- Consider using a separate staging/test store for development

## Revoking API Keys

If you need to revoke an API key:

1. Go to **WooCommerce > Settings > Advanced > REST API**
2. Find the key in the list
3. Click **Revoke** (trash icon)
4. Confirm the action

You can then create a new key and update your `.env` file.

## Local Development with Local WordPress

If you're running WordPress locally (using Local, MAMP, XAMPP, etc.):

Your `WC_STORE_URL` might be something like:
- `http://localhost:8888` (MAMP)
- `http://yoursite.local` (Local by Flywheel)
- `http://localhost/wordpress` (XAMPP)

**Note:** Some local development setups use HTTP instead of HTTPS. This works for testing, but always use HTTPS in production.

## Need Help?

Check the main README.md for more information or refer to WooCommerce's official documentation:
- [WooCommerce REST API Documentation](https://woocommerce.github.io/woocommerce-rest-api-docs/)
- [Authentication Guide](https://woocommerce.github.io/woocommerce-rest-api-docs/#authentication)
