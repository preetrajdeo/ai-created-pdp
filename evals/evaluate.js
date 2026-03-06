/**
 * Evaluation Script for AI Product Description Generator
 *
 * This script evaluates the quality of AI-generated product descriptions
 * by comparing them against gold standard examples using both automated
 * metrics and LLM-as-Judge evaluation.
 */

const fs = require('fs').promises;
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

/**
 * Automated Metrics Module
 */
class AutomatedMetrics {
  /**
   * Count words in HTML content (excluding HTML tags)
   */
  static countWords(html) {
    const text = html.replace(/<[^>]*>/g, ' ').trim();
    const words = text.split(/\s+/).filter(word => word.length > 0);
    return words.length;
  }

  /**
   * Count bullet points in HTML
   */
  static countBullets(html) {
    const liMatches = html.match(/<li>/gi);
    return liMatches ? liMatches.length : 0;
  }

  /**
   * Validate HTML structure
   */
  static validateHTML(html) {
    const errors = [];

    // Check for proper <ul> tags
    const ulOpen = (html.match(/<ul>/gi) || []).length;
    const ulClose = (html.match(/<\/ul>/gi) || []).length;
    if (ulOpen !== ulClose) {
      errors.push(`Mismatched <ul> tags: ${ulOpen} opening, ${ulClose} closing`);
    }

    // Check for proper <li> tags
    const liOpen = (html.match(/<li>/gi) || []).length;
    const liClose = (html.match(/<\/li>/gi) || []).length;
    if (liOpen !== liClose) {
      errors.push(`Mismatched <li> tags: ${liOpen} opening, ${liClose} closing`);
    }

    // Check for proper <p> tags
    const pOpen = (html.match(/<p>/gi) || []).length;
    const pClose = (html.match(/<\/p>/gi) || []).length;
    if (pOpen !== pClose) {
      errors.push(`Mismatched <p> tags: ${pOpen} opening, ${pClose} closing`);
    }

    // Check if bullets are inside <ul>
    if (liOpen > 0 && ulOpen === 0) {
      errors.push('Found <li> tags without <ul> wrapper');
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Check keyword coverage
   */
  static checkKeywordCoverage(html, keywords) {
    const text = html.replace(/<[^>]*>/g, ' ').toLowerCase();
    const coverage = {};
    let totalFound = 0;

    keywords.forEach(keyword => {
      const found = text.includes(keyword.toLowerCase());
      coverage[keyword] = found;
      if (found) totalFound++;
    });

    return {
      coverage: coverage,
      percentage: keywords.length > 0 ? (totalFound / keywords.length) * 100 : 100,
      totalFound: totalFound,
      totalKeywords: keywords.length
    };
  }

  /**
   * Check if word count is in target range
   */
  static checkWordCountRange(wordCount, min = 200, max = 300) {
    return {
      count: wordCount,
      min: min,
      max: max,
      inRange: wordCount >= min && wordCount <= max,
      deviation: wordCount < min ? min - wordCount : (wordCount > max ? wordCount - max : 0)
    };
  }

  /**
   * Check if bullet count is in target range
   */
  static checkBulletCountRange(bulletCount, min = 3, max = 5) {
    return {
      count: bulletCount,
      min: min,
      max: max,
      inRange: bulletCount >= min && bulletCount <= max,
      deviation: bulletCount < min ? min - bulletCount : (bulletCount > max ? bulletCount - max : 0)
    };
  }

  /**
   * Run all automated metrics
   */
  static evaluate(generatedDescription, keywords = []) {
    const wordCount = this.countWords(generatedDescription);
    const bulletCount = this.countBullets(generatedDescription);
    const htmlValidation = this.validateHTML(generatedDescription);
    const keywordCoverage = this.checkKeywordCoverage(generatedDescription, keywords);
    const wordCountCheck = this.checkWordCountRange(wordCount);
    const bulletCountCheck = this.checkBulletCountRange(bulletCount);

    // Calculate overall automated score (0-100)
    let score = 0;
    let maxScore = 0;

    // Word count score (25 points)
    maxScore += 25;
    if (wordCountCheck.inRange) {
      score += 25;
    } else if (wordCountCheck.deviation <= 50) {
      score += 25 * (1 - wordCountCheck.deviation / 50);
    }

    // Bullet count score (25 points)
    maxScore += 25;
    if (bulletCountCheck.inRange) {
      score += 25;
    } else if (bulletCountCheck.deviation <= 2) {
      score += 25 * (1 - bulletCountCheck.deviation / 2);
    }

    // HTML validation score (25 points)
    maxScore += 25;
    if (htmlValidation.isValid) {
      score += 25;
    }

    // Keyword coverage score (25 points)
    maxScore += 25;
    score += (keywordCoverage.percentage / 100) * 25;

    return {
      score: Math.round(score),
      maxScore: maxScore,
      wordCount: wordCount,
      wordCountCheck: wordCountCheck,
      bulletCount: bulletCount,
      bulletCountCheck: bulletCountCheck,
      htmlValidation: htmlValidation,
      keywordCoverage: keywordCoverage
    };
  }
}

/**
 * LLM-as-Judge Module
 */
class LLMJudge {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.endpoint = 'https://api.openai.com/v1/chat/completions';
  }

  /**
   * Call OpenAI API to evaluate content
   */
  async evaluate(productTitle, productInfo, generatedDescription, goldStandardDescription, keywords = []) {
    const prompt = `You are an expert e-commerce copywriter evaluating AI-generated product descriptions.

PRODUCT INFORMATION:
Title: ${productTitle}
Info: ${productInfo}
Keywords to include: ${keywords.join(', ') || 'None specified'}

GOLD STANDARD DESCRIPTION (reference example):
${goldStandardDescription}

GENERATED DESCRIPTION (to evaluate):
${generatedDescription}

EVALUATION CRITERIA:

1. OVERALL QUALITY (1-10): Rate the overall effectiveness of the generated description
   - Is it compelling and professional?
   - Does it effectively sell the product?
   - Is it well-structured and easy to read?

2. TONE CONSISTENCY (1-10): How well does the tone match best practices?
   - Casual and conversational (not overly formal)
   - Friendly but professional
   - No excessive enthusiasm or emojis
   - Natural and authentic voice

3. ACCURACY (1-10): How accurately does it represent the product information?
   - All claims are backed by the provided product info
   - No fabricated details or unsupported claims
   - Focuses on real features and benefits

4. STRUCTURE (1-10): How well does it follow the required structure?
   - Engaging intro paragraphs (1-2)
   - Clear bullet points (3-5) in HTML format
   - Strong closing paragraphs (1-2)
   - Proper HTML formatting

5. KEYWORD USAGE (1-10): How naturally are keywords incorporated?
   - All required keywords present
   - Keywords used naturally and contextually
   - Not keyword-stuffed or forced

6. SIMILARITY TO GOLD STANDARD (1-10): Style and quality comparison
   - Similar level of detail and depth
   - Comparable writing quality
   - Matches the professional standard

Please respond with ONLY a JSON object in this exact format:
{
  "overallQuality": <score 1-10>,
  "toneConsistency": <score 1-10>,
  "accuracy": <score 1-10>,
  "structure": <score 1-10>,
  "keywordUsage": <score 1-10>,
  "similarityToGoldStandard": <score 1-10>,
  "averageScore": <average of all scores>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "suggestions": ["suggestion 1", "suggestion 2"]
}`;

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          response_format: {
            type: 'json_object'
          },
          temperature: 0.3
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const content = JSON.parse(data.choices[0].message.content);

      return content;
    } catch (error) {
      console.error('LLM Judge evaluation failed:', error.message);
      throw error;
    }
  }
}

/**
 * Description Generator Module
 * Simulates the WordPress plugin's OpenAI description generation
 */
class DescriptionGenerator {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.endpoint = 'https://api.openai.com/v1/chat/completions';
  }

  /**
   * Generate product description (mimics the WordPress plugin logic)
   */
  async generate(productTitle, productInfo, keywords = []) {
    const keywordsNote = keywords.length > 0
      ? `\n\nIMPORTANT: You MUST naturally incorporate ALL of these keywords in the generated content: ${keywords.join(', ')}\nEnsure every keyword appears at least once. Use them naturally and contextually.`
      : '';

    const prompt = `You are a professional e-commerce copywriter. Create a compelling, SEO-optimized product description using proven copywriting techniques.

COPYWRITING FRAMEWORK - Apply these techniques:
1. PROBLEM-SOLVING: Anticipate customer concerns and provide solutions (e.g., sizing, fit, compatibility, durability)
2. RELATABLE LANGUAGE: Use clear, straightforward language. Keep it casual like chatting with a friend, not overly emotional or dramatic
3. BACK UP CLAIMS: If making strong statements ('best', 'longest-lasting'), support with specific evidence or measurable details
4. AVOID THIN CONTENT: Ensure descriptions are detailed, relevant, and value-adding. Use specific features and benefits
5. TONE OF VOICE: Write in a casual, conversational tone - friendly but not overly enthusiastic. Keep it natural and authentic

FORMATTING RULES:
- NEVER use emojis in any content
- Keep the tone friendly and casual, not overly emotional or dramatic
- Avoid exclamation marks unless absolutely necessary
- Write like you're recommending a product to a friend

Product Title: ${productTitle}
Basic Info: ${productInfo}

Generate a comprehensive product description with the following structure:
   - Start with 1-2 engaging intro paragraphs (100-150 words) that set the context and highlight the main value proposition
   - Follow with 3-5 bullet points (as an HTML unordered list <ul><li>) highlighting key features and benefits
   - End with 1-2 closing paragraphs (50-100 words) that reinforce the value and encourage purchase
   - Total: 200-300 words including bullets
   - Format the bullets as proper HTML: <ul><li>First benefit</li><li>Second benefit</li></ul>${keywordsNote}

Format as JSON:
{
  "description": "..."
}`;

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          response_format: {
            type: 'json_object'
          },
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const content = JSON.parse(data.choices[0].message.content);

      return content.description;
    } catch (error) {
      console.error('Description generation failed:', error.message);
      throw error;
    }
  }
}

/**
 * Report Generator Module
 */
class ReportGenerator {
  /**
   * Generate a comprehensive evaluation report
   */
  static generate(evaluationResults) {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalEvaluations: evaluationResults.length,
        averageAutomatedScore: 0,
        averageLLMScore: 0,
        passRate: 0
      },
      results: evaluationResults,
      insights: []
    };

    // Calculate summary statistics
    if (evaluationResults.length > 0) {
      const automatedScores = evaluationResults.map(r => r.automatedMetrics.score);
      const llmScores = evaluationResults.map(r => r.llmJudge.averageScore * 10);

      report.summary.averageAutomatedScore = Math.round(
        automatedScores.reduce((a, b) => a + b, 0) / automatedScores.length
      );

      report.summary.averageLLMScore = Math.round(
        llmScores.reduce((a, b) => a + b, 0) / llmScores.length
      );

      // Pass rate: both automated and LLM scores >= 70
      const passed = evaluationResults.filter(r =>
        r.automatedMetrics.score >= 70 && (r.llmJudge.averageScore * 10) >= 70
      );
      report.summary.passRate = Math.round((passed.length / evaluationResults.length) * 100);
    }

    // Generate insights
    report.insights = this.generateInsights(evaluationResults);

    return report;
  }

  /**
   * Generate insights from evaluation results
   */
  static generateInsights(results) {
    const insights = [];

    // Word count insights
    const wordCountIssues = results.filter(r => !r.automatedMetrics.wordCountCheck.inRange);
    if (wordCountIssues.length > 0) {
      const tooShort = wordCountIssues.filter(r =>
        r.automatedMetrics.wordCount < r.automatedMetrics.wordCountCheck.min
      ).length;
      const tooLong = wordCountIssues.filter(r =>
        r.automatedMetrics.wordCount > r.automatedMetrics.wordCountCheck.max
      ).length;

      if (tooShort > 0) {
        insights.push(`${tooShort} descriptions are too short (< 200 words)`);
      }
      if (tooLong > 0) {
        insights.push(`${tooLong} descriptions are too long (> 300 words)`);
      }
    }

    // Bullet count insights
    const bulletCountIssues = results.filter(r => !r.automatedMetrics.bulletCountCheck.inRange);
    if (bulletCountIssues.length > 0) {
      insights.push(`${bulletCountIssues.length} descriptions have bullet count outside 3-5 range`);
    }

    // HTML validation insights
    const htmlIssues = results.filter(r => !r.automatedMetrics.htmlValidation.isValid);
    if (htmlIssues.length > 0) {
      insights.push(`${htmlIssues.length} descriptions have HTML validation errors`);
    }

    // Keyword coverage insights
    const keywordIssues = results.filter(r => r.automatedMetrics.keywordCoverage.percentage < 100);
    if (keywordIssues.length > 0) {
      insights.push(`${keywordIssues.length} descriptions missing some required keywords`);
    }

    // LLM Judge insights - collect most common weaknesses
    const allWeaknesses = results.flatMap(r => r.llmJudge.weaknesses || []);
    if (allWeaknesses.length > 0) {
      const weaknessCount = {};
      allWeaknesses.forEach(w => {
        const normalized = w.toLowerCase();
        weaknessCount[normalized] = (weaknessCount[normalized] || 0) + 1;
      });

      const topWeaknesses = Object.entries(weaknessCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      topWeaknesses.forEach(([weakness, count]) => {
        insights.push(`Common weakness: "${weakness}" (${count} occurrences)`);
      });
    }

    return insights;
  }

  /**
   * Format report as markdown
   */
  static toMarkdown(report) {
    let md = `# AI Product Description Evaluation Report\n\n`;
    md += `**Generated:** ${new Date(report.timestamp).toLocaleString()}\n\n`;

    md += `## Summary\n\n`;
    md += `- **Total Evaluations:** ${report.summary.totalEvaluations}\n`;
    md += `- **Average Automated Score:** ${report.summary.averageAutomatedScore}/100\n`;
    md += `- **Average LLM Score:** ${report.summary.averageLLMScore}/100\n`;
    md += `- **Pass Rate:** ${report.summary.passRate}% (both scores >= 70)\n\n`;

    if (report.insights.length > 0) {
      md += `## Key Insights\n\n`;
      report.insights.forEach(insight => {
        md += `- ${insight}\n`;
      });
      md += `\n`;
    }

    md += `## Detailed Results\n\n`;

    report.results.forEach((result, index) => {
      md += `### ${index + 1}. ${result.productTitle}\n\n`;

      md += `**Automated Metrics:** ${result.automatedMetrics.score}/100\n`;
      md += `- Word Count: ${result.automatedMetrics.wordCount} (target: 200-300) ${result.automatedMetrics.wordCountCheck.inRange ? '✓' : '✗'}\n`;
      md += `- Bullet Count: ${result.automatedMetrics.bulletCount} (target: 3-5) ${result.automatedMetrics.bulletCountCheck.inRange ? '✓' : '✗'}\n`;
      md += `- HTML Valid: ${result.automatedMetrics.htmlValidation.isValid ? '✓' : '✗'}\n`;
      md += `- Keyword Coverage: ${result.automatedMetrics.keywordCoverage.percentage.toFixed(0)}% (${result.automatedMetrics.keywordCoverage.totalFound}/${result.automatedMetrics.keywordCoverage.totalKeywords})\n\n`;

      if (!result.automatedMetrics.htmlValidation.isValid) {
        md += `**HTML Errors:**\n`;
        result.automatedMetrics.htmlValidation.errors.forEach(err => {
          md += `  - ${err}\n`;
        });
        md += `\n`;
      }

      md += `**LLM Judge:** ${(result.llmJudge.averageScore * 10).toFixed(1)}/100\n`;
      md += `- Overall Quality: ${result.llmJudge.overallQuality}/10\n`;
      md += `- Tone Consistency: ${result.llmJudge.toneConsistency}/10\n`;
      md += `- Accuracy: ${result.llmJudge.accuracy}/10\n`;
      md += `- Structure: ${result.llmJudge.structure}/10\n`;
      md += `- Keyword Usage: ${result.llmJudge.keywordUsage}/10\n`;
      md += `- Similarity to Gold Standard: ${result.llmJudge.similarityToGoldStandard}/10\n\n`;

      if (result.llmJudge.strengths && result.llmJudge.strengths.length > 0) {
        md += `**Strengths:**\n`;
        result.llmJudge.strengths.forEach(s => {
          md += `- ${s}\n`;
        });
        md += `\n`;
      }

      if (result.llmJudge.weaknesses && result.llmJudge.weaknesses.length > 0) {
        md += `**Weaknesses:**\n`;
        result.llmJudge.weaknesses.forEach(w => {
          md += `- ${w}\n`;
        });
        md += `\n`;
      }

      if (result.llmJudge.suggestions && result.llmJudge.suggestions.length > 0) {
        md += `**Suggestions:**\n`;
        result.llmJudge.suggestions.forEach(s => {
          md += `- ${s}\n`;
        });
        md += `\n`;
      }

      md += `---\n\n`;
    });

    return md;
  }
}

/**
 * Main Evaluation Runner
 */
async function runEvaluation() {
  console.log('Starting AI Product Description Evaluation...\n');

  // Check for API key
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('ERROR: OPENAI_API_KEY not found in environment variables');
    console.error('Please set OPENAI_API_KEY in your .env file');
    process.exit(1);
  }

  try {
    // Load gold standard data
    console.log('Loading gold standard data...');
    const goldStandardPath = path.join(__dirname, 'gold-standard.json');
    const goldStandardData = JSON.parse(await fs.readFile(goldStandardPath, 'utf8'));
    console.log(`Loaded ${goldStandardData.length} gold standard examples\n`);

    // Initialize modules
    const generator = new DescriptionGenerator(apiKey);
    const judge = new LLMJudge(apiKey);
    const evaluationResults = [];

    // Process each gold standard example
    for (let i = 0; i < goldStandardData.length; i++) {
      const example = goldStandardData[i];
      console.log(`\n[${i + 1}/${goldStandardData.length}] Evaluating: ${example.productTitle}`);
      console.log('─'.repeat(60));

      // Generate new description
      console.log('Generating description...');
      const generatedDescription = await generator.generate(
        example.productTitle,
        example.productInfo,
        example.keywords || []
      );

      // Run automated metrics
      console.log('Running automated metrics...');
      const automatedMetrics = AutomatedMetrics.evaluate(
        generatedDescription,
        example.keywords || []
      );
      console.log(`Automated Score: ${automatedMetrics.score}/100`);

      // Run LLM judge evaluation
      console.log('Running LLM-as-Judge evaluation...');
      const llmJudge = await judge.evaluate(
        example.productTitle,
        example.productInfo,
        generatedDescription,
        example.goldStandardDescription,
        example.keywords || []
      );
      console.log(`LLM Judge Score: ${(llmJudge.averageScore * 10).toFixed(1)}/100`);

      // Store results
      evaluationResults.push({
        id: example.id,
        productTitle: example.productTitle,
        productInfo: example.productInfo,
        keywords: example.keywords || [],
        goldStandardDescription: example.goldStandardDescription,
        generatedDescription: generatedDescription,
        automatedMetrics: automatedMetrics,
        llmJudge: llmJudge
      });
    }

    // Generate report
    console.log('\n\n' + '='.repeat(60));
    console.log('Generating evaluation report...');
    const report = ReportGenerator.generate(evaluationResults);

    // Save JSON report
    const jsonReportPath = path.join(__dirname, 'evaluation-report.json');
    await fs.writeFile(jsonReportPath, JSON.stringify(report, null, 2));
    console.log(`JSON report saved: ${jsonReportPath}`);

    // Save Markdown report
    const mdReport = ReportGenerator.toMarkdown(report);
    const mdReportPath = path.join(__dirname, 'evaluation-report.md');
    await fs.writeFile(mdReportPath, mdReport);
    console.log(`Markdown report saved: ${mdReportPath}`);

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('EVALUATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Evaluations: ${report.summary.totalEvaluations}`);
    console.log(`Average Automated Score: ${report.summary.averageAutomatedScore}/100`);
    console.log(`Average LLM Score: ${report.summary.averageLLMScore}/100`);
    console.log(`Pass Rate: ${report.summary.passRate}%`);

    if (report.insights.length > 0) {
      console.log('\nKey Insights:');
      report.insights.forEach(insight => console.log(`  - ${insight}`));
    }

    console.log('\n' + '='.repeat(60));
    console.log('Evaluation complete!');
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\nERROR during evaluation:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run evaluation if called directly
if (require.main === module) {
  runEvaluation();
}

// Export modules for testing
module.exports = {
  AutomatedMetrics,
  LLMJudge,
  DescriptionGenerator,
  ReportGenerator,
  runEvaluation
};
