require('dotenv').config();
const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const OpenAI = require('openai');
const cors = require('cors');
const axios = require('axios');
const WooCommerceRestApi = require('@woocommerce/woocommerce-rest-api').default;

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// WooCommerce API Configuration
const WC_STORE_URL = process.env.WC_STORE_URL;
const WC_CONSUMER_KEY = process.env.WC_CONSUMER_KEY;
const WC_CONSUMER_SECRET = process.env.WC_CONSUMER_SECRET;

// Initialize WooCommerce API client
const WooCommerce = new WooCommerceRestApi({
  url: WC_STORE_URL,
  consumerKey: WC_CONSUMER_KEY,
  consumerSecret: WC_CONSUMER_SECRET,
  version: 'wc/v3'
});

// Fetch inspiration content from URL
async function fetchInspirationContent(url) {
  if (!url || url.trim() === '') return null;

  try {
    const response = await axios.get(url, {
      timeout: 5000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    // Return first 2000 chars of HTML (enough for AI to analyze style/voice)
    return response.data.substring(0, 2000);
  } catch (error) {
    console.error('Failed to fetch inspiration URL:', url, error.message);
    return null;
  }
}

// Generate enhanced product description
async function enhanceDescription(title, basicDescription, options = {}) {
  const {
    generateHeadline = true,
    generateBullets = true,
    generateDescription = true,
    generateMeta = true,
    headlineInspirationUrl = null,
    bulletsInspirationUrl = null,
    descriptionInspirationUrl = null,
    metaInspirationUrl = null
  } = options;

  // Fetch inspiration content for each element
  let headlineInspiration = '';
  let bulletsInspiration = '';
  let descriptionInspiration = '';
  let metaInspiration = '';

  if (generateHeadline && headlineInspirationUrl) {
    const content = await fetchInspirationContent(headlineInspirationUrl);
    if (content) {
      headlineInspiration = `\n   Style reference for headline: ${content.substring(0, 500)}`;
    }
  }

  if (generateBullets && bulletsInspirationUrl) {
    const content = await fetchInspirationContent(bulletsInspirationUrl);
    if (content) {
      bulletsInspiration = `\n   Style reference for bullets: ${content.substring(0, 500)}`;
    }
  }

  if (generateDescription && descriptionInspirationUrl) {
    const content = await fetchInspirationContent(descriptionInspirationUrl);
    if (content) {
      descriptionInspiration = `\n   Style reference for description: ${content.substring(0, 500)}`;
    }
  }

  if (generateMeta && metaInspirationUrl) {
    const content = await fetchInspirationContent(metaInspirationUrl);
    if (content) {
      metaInspiration = `\n   Style reference for meta: ${content.substring(0, 500)}`;
    }
  }

  // Build dynamic prompt based on what user wants generated
  const generateInstructions = [];
  if (generateHeadline) generateInstructions.push(`1. A catchy, benefit-focused headline (max 70 chars)${headlineInspiration}`);
  if (generateBullets) generateInstructions.push(`2. 3-5 bullet points highlighting key features/benefits${bulletsInspiration}`);
  if (generateDescription) generateInstructions.push(`3. A detailed description (2-3 paragraphs, ~150 words)${descriptionInspiration}`);
  if (generateMeta) generateInstructions.push(`4. SEO meta description (max 160 chars)${metaInspiration}`);

  const inspirationNote = (headlineInspiration || bulletsInspiration || descriptionInspiration || metaInspiration)
    ? '\n\nIMPORTANT: Use the style references above as inspiration for voice, tone, and writing style (but don\'t copy them directly).'
    : '';

  const prompt = `You are a professional e-commerce copywriter. Create a compelling, SEO-optimized product description.

Product Title: ${title}
Basic Info: ${basicDescription || 'No additional info provided'}

Generate ONLY the following (leave others as empty string or empty array):
${generateInstructions.join('\n')}${inspirationNote}

Format as JSON:
{
  "headline": "${generateHeadline ? '...' : ''}",
  "bullets": ${generateBullets ? '["...", "...", "..."]' : '[]'},
  "description": "${generateDescription ? '...' : ''}",
  "metaDescription": "${generateMeta ? '...' : ''}"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.7
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('OpenAI Error:', error);
    return {
      headline: generateHeadline ? title : '',
      bullets: generateBullets ? ['High quality product', 'Fast shipping', 'Great value'] : [],
      description: generateDescription ? (basicDescription || 'A great product you\'ll love!') : '',
      metaDescription: generateMeta ? title : ''
    };
  }
}

// Create product in WooCommerce Store
async function createWooCommerceProduct(productData, enhancedContent) {
  if (!WC_STORE_URL || !WC_CONSUMER_KEY || !WC_CONSUMER_SECRET) {
    throw new Error('WooCommerce API credentials not configured');
  }

  // Combine bullets and description for WooCommerce product description
  const bulletList = enhancedContent.bullets.map(b => `• ${b}`).join('\n');
  const fullDescription = `${enhancedContent.description}\n\n${bulletList}`;

  // WooCommerce REST API v3 format
  const wooProduct = {
    name: productData.title,
    type: 'simple',
    regular_price: parseFloat(productData.price).toFixed(2),
    description: fullDescription,
    short_description: enhancedContent.metaDescription,
    status: 'publish',
    manage_stock: false,
    catalog_visibility: 'visible'
  };

  console.log('Sending to WooCommerce:', JSON.stringify(wooProduct, null, 2));

  try {
    // Use WooCommerce REST API library (handles OAuth 1.0a automatically)
    const response = await WooCommerce.post('products', wooProduct);

    console.log('WooCommerce response:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('WooCommerce API Error:', error.response?.status);
    console.error('WooCommerce API Error Data:', JSON.stringify(error.response?.data, null, 2) || error.message);
    const errorMsg = error.response?.data?.message || error.message;
    throw new Error(`Failed to create product in WooCommerce: ${errorMsg}`);
  }
}

// POST endpoint to process CSV
app.post('/api/generate', upload.single('csv'), async (req, res) => {
  const results = [];
  const filePath = req.file.path;
  const publishToWooCommerce = req.body.publishToWooCommerce === 'true';

  console.log('Processing CSV...');
  console.log('Publish to WooCommerce:', publishToWooCommerce);

  // Read CSV
  fs.createReadStream(filePath)
    .pipe(csv())
    .on('data', (row) => {
      results.push(row);
    })
    .on('end', async () => {
      console.log(`Found ${results.length} rows in CSV`);

      // Filter out example rows (where title contains "EXAMPLE" or is the exact example from template)
      const productsToProcess = results.filter(row => {
        const isExample =
          row.title?.toUpperCase().includes('EXAMPLE') ||
          row.title === 'Premium Wireless Headphones' ||
          row.title === '';
        return !isExample;
      });

      console.log(`Processing ${productsToProcess.length} products (skipped ${results.length - productsToProcess.length} example rows)`);

      // Process each product
      const enhanced = [];
      for (const product of productsToProcess) {
        console.log(`Enhancing: ${product.title}`);

        // Parse Y/N flags (default to Y if column missing for backward compatibility)
        const shouldGenerateHeadline = (product.generate_headline || 'Y').toUpperCase() === 'Y';
        const shouldGenerateBullets = (product.generate_bullets || 'Y').toUpperCase() === 'Y';
        const shouldGenerateDescription = (product.generate_description || 'Y').toUpperCase() === 'Y';
        const shouldGenerateMeta = (product.generate_meta || 'Y').toUpperCase() === 'Y';

        const aiContent = await enhanceDescription(
          product.title,
          product.description,
          {
            generateHeadline: shouldGenerateHeadline,
            generateBullets: shouldGenerateBullets,
            generateDescription: shouldGenerateDescription,
            generateMeta: shouldGenerateMeta,
            headlineInspirationUrl: product.headline_inspiration_url || null,
            bulletsInspirationUrl: product.bullets_inspiration_url || null,
            descriptionInspirationUrl: product.description_inspiration_url || null,
            metaInspirationUrl: product.meta_inspiration_url || null
          }
        );

        const productResult = {
          original: product,
          enhanced: aiContent,
          wooCommerceProduct: null,
          wooCommerceError: null
        };

        // Optionally publish to WooCommerce
        if (publishToWooCommerce) {
          try {
            console.log(`Publishing to WooCommerce: ${product.title}`);
            const wooResult = await createWooCommerceProduct(product, aiContent);
            productResult.wooCommerceProduct = wooResult;
            console.log(`✓ Published to WooCommerce: ${product.title}`);
          } catch (error) {
            console.error(`✗ Failed to publish: ${product.title}`, error.message);
            productResult.wooCommerceError = error.message;
          }
        }

        enhanced.push(productResult);
      }

      // Clean up
      fs.unlinkSync(filePath);

      res.json({
        success: true,
        count: enhanced.length,
        publishedToWooCommerce: publishToWooCommerce,
        products: enhanced
      });
    });
});

// Simple test endpoint
app.get('/api/test', (req, res) => {
  res.json({ status: 'Server is running!' });
});

// Download CSV template endpoint
app.get('/api/download-template', (req, res) => {
  const csvContent = `title,price,description,generate_headline,generate_bullets,generate_description,generate_meta,headline_inspiration_url,bullets_inspiration_url,description_inspiration_url,meta_inspiration_url
EXAMPLE - Premium Wireless Headphones,149.99,High-quality Bluetooth headphones with noise cancellation,Y,Y,Y,Y,https://www.apple.com/airpods,https://www.bose.com/headphones,https://www.sony.com/headphones,https://www.beats.com/headphones
EXAMPLE - Lavender candle,20,"Lavender, earthy, natural oils, pink",Y,N,Y,Y,,,,`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="product-template.csv"');
  res.send(csvContent);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Open http://localhost:${PORT} to get started`);
});
