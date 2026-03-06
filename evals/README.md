# AI Product Description Evaluation System

This evaluation system assesses the quality of AI-generated product descriptions using both automated metrics and LLM-as-Judge evaluation.

## Overview

The evaluation system:
1. Loads gold standard product description examples
2. Generates new descriptions using the same product info
3. Evaluates generated descriptions using automated metrics
4. Uses GPT-4o as a judge to assess quality
5. Generates comprehensive reports

## Setup

### Prerequisites

- Node.js (v14 or higher)
- OpenAI API key

### Installation

1. Install dependencies:
```bash
npm install dotenv
```

2. Ensure your `.env` file in the parent directory contains:
```
OPENAI_API_KEY=sk-...your-key-here...
```

## Gold Standard Data

Edit `gold-standard.json` to add your best product description examples. Each entry should include:

```json
{
  "id": "unique-id",
  "productTitle": "Product Name",
  "productInfo": "Brief product information that would be entered by the user",
  "goldStandardDescription": "<p>Your best description with HTML bullets...</p>",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}
```

### Tips for Gold Standard Examples

- Include diverse product types
- Use your best-performing descriptions
- Ensure descriptions follow your desired structure (intro → bullets → closing)
- Include proper HTML formatting with `<p>`, `<ul>`, and `<li>` tags
- Add relevant keywords that should appear in generated content

## Running Evaluations

Run the evaluation script:

```bash
node evaluate.js
```

The script will:
1. Load all examples from `gold-standard.json`
2. Generate new descriptions for each product
3. Run automated and LLM evaluations
4. Save reports to:
   - `evaluation-report.json` (detailed JSON data)
   - `evaluation-report.md` (human-readable markdown)

## Evaluation Metrics

### Automated Metrics (0-100 score)

1. **Word Count (25 points)**: Target 200-300 words
2. **Bullet Count (25 points)**: Target 3-5 bullets
3. **HTML Validation (25 points)**: Proper tag structure
4. **Keyword Coverage (25 points)**: All keywords included

### LLM Judge Evaluation (1-10 scale for each)

1. **Overall Quality**: Effectiveness and professionalism
2. **Tone Consistency**: Matches casual, conversational style
3. **Accuracy**: Represents product info correctly
4. **Structure**: Follows required format
5. **Keyword Usage**: Natural keyword incorporation
6. **Similarity to Gold Standard**: Style and quality match

## Understanding Reports

### Summary Section

- **Total Evaluations**: Number of products evaluated
- **Average Automated Score**: Mean automated metrics score
- **Average LLM Score**: Mean LLM judge score (converted to 0-100)
- **Pass Rate**: Percentage with both scores ≥ 70

### Key Insights

Automatically generated observations about:
- Word count issues (too short/long)
- Bullet count problems
- HTML validation errors
- Missing keywords
- Common weaknesses identified by LLM judge

### Detailed Results

For each product:
- Automated metric breakdown
- LLM judge scores by category
- Strengths identified
- Weaknesses identified
- Improvement suggestions

## Interpreting Scores

### Score Ranges

- **90-100**: Excellent, production-ready
- **70-89**: Good, minor improvements needed
- **50-69**: Acceptable, notable issues to address
- **Below 50**: Poor, significant problems

### Pass Threshold

Descriptions should achieve:
- Automated score ≥ 70
- LLM judge score ≥ 70

## Improving Results

If evaluations show low scores:

1. **Low Word Count**: Increase prompt guidance for detail
2. **Wrong Bullet Count**: Adjust prompt to specify exact count
3. **HTML Errors**: Improve prompt examples for HTML structure
4. **Missing Keywords**: Strengthen keyword incorporation instructions
5. **Low LLM Scores**: Review and adjust copywriting framework in prompt

## Customization

### Adjusting Target Ranges

Edit `evaluate.js` to change target ranges:

```javascript
// Word count range
static checkWordCountRange(wordCount, min = 200, max = 300)

// Bullet count range
static checkBulletCountRange(bulletCount, min = 3, max = 5)
```

### Changing LLM Judge Model

Update the model in the `LLMJudge.evaluate()` method:

```javascript
model: 'gpt-4o'  // or 'gpt-4o-mini' for faster/cheaper
```

### Modifying Evaluation Criteria

Edit the LLM judge prompt in `evaluate.js` to add/remove criteria or change scoring emphasis.

## Cost Considerations

Each evaluation makes 2 OpenAI API calls:
1. **gpt-4o-mini** to generate description (~$0.001)
2. **gpt-4o** to judge quality (~$0.01)

For 10 gold standard examples:
- Cost: ~$0.11 per full evaluation run
- Time: ~30-60 seconds

## Example Workflow

1. **Initial Setup**: Add 5-10 gold standard examples
2. **Baseline Run**: Run evaluation to get initial scores
3. **Prompt Tuning**: Adjust prompts based on weaknesses
4. **Re-evaluate**: Run again to measure improvement
5. **Iterate**: Repeat until pass rate ≥ 90%

## Troubleshooting

### "OPENAI_API_KEY not found"
- Check `.env` file exists in parent directory
- Verify key is set correctly: `OPENAI_API_KEY=sk-...`

### "Failed to connect to OpenAI API"
- Check internet connection
- Verify API key is valid and has credits
- Check OpenAI service status

### Low Scores
- Review gold standard examples for quality
- Check if product info is detailed enough
- Compare generated vs gold standard descriptions manually
- Review LLM judge feedback for specific issues

## Files

- `evaluate.js`: Main evaluation script
- `gold-standard.json`: Gold standard examples (you edit this)
- `evaluation-report.json`: Latest evaluation results (generated)
- `evaluation-report.md`: Human-readable report (generated)
- `README.md`: This file

## Next Steps

After establishing good evaluation scores for descriptions:
1. Expand evaluation to include Headlines
2. Add Meta Description evaluation
3. Build automated regression testing
4. Set up continuous evaluation pipeline
