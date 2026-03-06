# Wix Integration Setup Guide

This guide will help you connect your Wix store to the AI Product Description Generator.

## Prerequisites

- A Wix store with products enabled
- Account owner or co-owner access to the Wix account
- Wix Enterprise plan (API Keys are an Enterprise feature)

## Step 1: Get Your Wix API Key

1. Go to your Wix dashboard
2. Navigate to: **Settings > Business Info > API Keys**
   - Or visit directly: https://www.wix.com/my-account/site-selector/?buttonText=Select%20Site&title=Select%20a%20Site&autoSelectOnSingleSite=true&actionUrl=https:%2F%2Fwww.wix.com%2Fdashboard%2F%7B%7BmetaSiteId%7D%7D%2Fapi-keys
3. Click **"Create API Key"**
4. Give it a name (e.g., "AI Product Generator")
5. Under **Permissions**, select:
   - ✓ **Wix Stores** - Manage Products
6. Click **"Create"**
7. **Copy the API Key** (you won't be able to see it again!)

## Step 2: Find Your Account ID and Site ID

### Option A: From the API Keys Page
When you create the API key, Wix will show you:
- **Account ID** - Usually starts with numbers
- **Site ID** - A long alphanumeric string

### Option B: From Your Dashboard URL
Look at your Wix dashboard URL:
```
https://www.wix.com/dashboard/{SITE_ID}/home
```
The `{SITE_ID}` is the part between `/dashboard/` and `/home`

For Account ID, it's shown in the API keys section.

## Step 3: Add to Your .env File

Open `/Users/preetrajdeo/Desktop/ai-created-pdp/.env` and update these lines:

```bash
WIX_API_KEY=your-actual-api-key-here
WIX_ACCOUNT_ID=your-account-id-here
WIX_SITE_ID=your-site-id-here
```

## Step 4: Restart the Server

If the server is already running, restart it:

```bash
# Stop the server (Ctrl+C in the terminal)
# Then restart:
node server.js
```

## Step 5: Test It!

1. Go to http://localhost:3000
2. Upload a CSV file with products
3. **Check the box** "Publish directly to Wix Store"
4. Click "Generate AI Descriptions"
5. Wait for processing
6. You should see green "✓ Published to Wix Store" badges
7. Go to your Wix dashboard > Products to see the new products!

## Troubleshooting

### "Wix API credentials not configured"
- Make sure you added all three values to `.env`
- Make sure there are no extra spaces or quotes around the values
- Restart the server after editing `.env`

### "Failed to create product in Wix"
- Check that your API key has "Manage Products" permission for Wix Stores
- Verify your Site ID is correct (it's the specific site, not account)
- Make sure your Wix store is active and not in maintenance mode

### "Unauthorized" or "Forbidden" errors
- Your API key might have expired or been revoked
- You might not have the right permissions on the Wix account
- The Site ID might belong to a different account

## Testing Without Wix

Don't have a Wix store yet? No problem!

- Just leave the checkbox **unchecked**
- The app will generate AI descriptions without publishing
- You can review the descriptions and manually copy them to any platform

## Security Notes

- **Never commit your .env file to Git!** (It's already in .gitignore)
- Keep your API key secret - treat it like a password
- If you accidentally expose your API key, revoke it immediately in Wix and create a new one
- Consider using a separate Wix test store for development

## What Products Are Created?

The app creates products in Wix with:
- **Name**: From CSV `title` column
- **Price**: From CSV `price` column
- **Description**: AI-generated description + bullet points
- **SEO Meta**: AI-generated meta description
- **Status**: Visible (live in store)
- **Type**: Physical product

## Need Help?

Check the main README.md for more information or refer to Wix's official documentation:
- https://dev.wix.com/docs/rest/business-solutions/stores/about-wix-stores
- https://support.wix.com/en/article/wix-enterprise-using-wix-api-keys
