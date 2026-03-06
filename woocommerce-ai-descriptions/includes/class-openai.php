<?php
/**
 * OpenAI Integration Class
 *
 * Handles OpenAI API integration for generating product descriptions
 *
 * @package WC_AI_Descriptions
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

/**
 * OpenAI Class
 */
class WC_AI_Descriptions_OpenAI {

	/**
	 * OpenAI API endpoint
	 *
	 * @var string
	 */
	private $api_endpoint = 'https://api.openai.com/v1/chat/completions';

	/**
	 * OpenAI API key
	 *
	 * @var string
	 */
	private $api_key;

	/**
	 * Constructor
	 */
	public function __construct() {
		// Get API key from WordPress options
		$this->api_key = get_option( 'wc_ai_desc_openai_key' );

		// Fallback to environment variable if option is not set
		if ( empty( $this->api_key ) && defined( 'WC_AI_DESC_OPENAI_KEY' ) ) {
			$this->api_key = WC_AI_DESC_OPENAI_KEY;
		}

		// Try to get from .env file (for development)
		// Check multiple possible locations
		if ( empty( $this->api_key ) ) {
			$env_paths = array(
				dirname( dirname( dirname( __FILE__ ) ) ) . '/.env', // Plugin directory
				'/Users/preetrajdeo/Desktop/ai-created-pdp/.env',      // Original project directory
			);

			foreach ( $env_paths as $env_file ) {
				if ( file_exists( $env_file ) ) {
					$env_contents = file_get_contents( $env_file );
					if ( preg_match( '/OPENAI_API_KEY=(.+)/', $env_contents, $matches ) ) {
						$this->api_key = trim( $matches[1] );
						break;
					}
				}
			}
		}
	}

	/**
	 * Fetch inspiration content from URL
	 *
	 * @param string $url The URL to fetch content from.
	 * @return string|null The fetched content or null on failure.
	 */
	public function fetch_inspiration_content( $url ) {
		if ( empty( $url ) || ! filter_var( $url, FILTER_VALIDATE_URL ) ) {
			return null;
		}

		$response = wp_remote_get(
			$url,
			array(
				'timeout'    => 5,
				'user-agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
				'sslverify'  => true,
			)
		);

		if ( is_wp_error( $response ) ) {
			error_log( 'WC AI Descriptions: Failed to fetch inspiration URL: ' . $url . ' - ' . $response->get_error_message() );
			return null;
		}

		$body = wp_remote_retrieve_body( $response );

		// Return first 2000 chars of HTML (enough for AI to analyze style/voice)
		return substr( $body, 0, 2000 );
	}

	/**
	 * Generate enhanced product description using OpenAI
	 *
	 * @param string $title Product title.
	 * @param string $basic_description Basic product description.
	 * @param array  $options Options for generation.
	 * @return array|WP_Error Generated content or error.
	 */
	public function enhance_description( $title, $basic_description, $options = array() ) {
		// Check if API key is configured
		if ( empty( $this->api_key ) ) {
			return new WP_Error(
				'no_api_key',
				__( 'OpenAI API key is not configured. Please contact the administrator.', 'wc-ai-descriptions' )
			);
		}

		// Parse options
		$defaults = array(
			'generate_headline'           => true,
			'generate_bullets'            => true,
			'generate_description'        => true,
			'generate_meta'               => true,
			'headline_inspiration_url'    => null,
			'bullets_inspiration_url'     => null,
			'description_inspiration_url' => null,
			'meta_inspiration_url'        => null,
		);

		$options = wp_parse_args( $options, $defaults );

		// Fetch inspiration content for each element
		$headline_inspiration = '';
		$description_inspiration = '';
		$meta_inspiration = '';

		if ( $options['generate_headline'] && ! empty( $options['headline_inspiration_url'] ) ) {
			$content = $this->fetch_inspiration_content( $options['headline_inspiration_url'] );
			if ( $content ) {
				$headline_inspiration = "\n   Style reference for headline: " . substr( $content, 0, 500 );
			}
		}

		if ( $options['generate_description'] && ! empty( $options['description_inspiration_url'] ) ) {
			$content = $this->fetch_inspiration_content( $options['description_inspiration_url'] );
			if ( $content ) {
				$description_inspiration = "\n   Style reference for description: " . substr( $content, 0, 500 );
			}
		}

		if ( $options['generate_meta'] && ! empty( $options['meta_inspiration_url'] ) ) {
			$content = $this->fetch_inspiration_content( $options['meta_inspiration_url'] );
			if ( $content ) {
				$meta_inspiration = "\n   Style reference for meta: " . substr( $content, 0, 500 );
			}
		}

		// Build dynamic prompt based on what user wants generated
		$generate_instructions = array();
		if ( $options['generate_headline'] ) {
			$generate_instructions[] = '1. A catchy, benefit-focused headline (max 70 chars)' . $headline_inspiration;
		}
		if ( $options['generate_description'] ) {
			// Description now includes bullets inline
			$generate_instructions[] = '2. A comprehensive product description with the following structure:' . $description_inspiration . '
   - Start with 1-2 engaging intro paragraphs (100-150 words) that set the context and highlight the main value proposition
   - Follow with 3-5 bullet points (as an HTML unordered list <ul><li>) highlighting key features and benefits
   - End with 1-2 closing paragraphs (50-100 words) that reinforce the value and encourage purchase
   - Total: 200-300 words including bullets
   - Format the bullets as proper HTML: <ul><li>First benefit</li><li>Second benefit</li></ul>';
		}
		if ( $options['generate_meta'] ) {
			$generate_instructions[] = '3. SEO meta description (max 160 chars)' . $meta_inspiration;
		}

		$inspiration_note = '';
		if ( $headline_inspiration || $description_inspiration || $meta_inspiration ) {
			$inspiration_note = "\n\nIMPORTANT: Use the style references above as inspiration for voice, tone, and writing style (but don't copy them directly).";
		}

		// Check if keywords are provided in the basic description
		$keywords_note = '';
		if ( ! empty( $basic_description ) && preg_match( '/keywords?:\s*(.+)/i', $basic_description, $matches ) ) {
			$keywords = trim( $matches[1] );
			$keywords_note = "\n\nIMPORTANT: You MUST naturally incorporate ALL of these keywords in the generated content: " . $keywords;
			$keywords_note .= "\nEnsure every keyword appears at least once across the headline, bullets, and/or description. Use them naturally and contextually.";
		}

		// Check if this is a refinement with feedback
		$feedback_note = '';
		if ( ! empty( $options['feedback'] ) && ! empty( $options['current_content'] ) ) {
			$current_content = json_decode( $options['current_content'], true );
			if ( $current_content ) {
				$feedback_note = "\n\nREFINEMENT REQUEST:\nYou previously generated the following content:\n";
				if ( isset( $current_content['headline'] ) ) {
					$feedback_note .= "- Headline: " . $current_content['headline'] . "\n";
				}
				if ( isset( $current_content['description'] ) ) {
					$feedback_note .= "- Description: " . substr( $current_content['description'], 0, 300 ) . "...\n";
				}
				$feedback_note .= "\nUser feedback: " . $options['feedback'];
				$feedback_note .= "\n\nPlease generate NEW content that addresses this feedback while maintaining the same professional quality and style.";
			}
		}

		$prompt = "You are a professional e-commerce copywriter. Create a compelling, SEO-optimized product description using proven copywriting techniques.\n\n";
		$prompt .= "COPYWRITING FRAMEWORK - Apply these techniques:\n";
		$prompt .= "1. PROBLEM-SOLVING: Anticipate customer concerns and provide solutions (e.g., sizing, fit, compatibility, durability)\n";
		$prompt .= "2. RELATABLE LANGUAGE: Use clear, straightforward language. Keep it casual like chatting with a friend, not overly emotional or dramatic\n";
		$prompt .= "3. BACK UP CLAIMS: If making strong statements ('best', 'longest-lasting'), support with specific evidence or measurable details\n";
		$prompt .= "4. AVOID THIN CONTENT: Ensure descriptions are detailed, relevant, and value-adding. Use specific features and benefits\n";
		$prompt .= "5. TONE OF VOICE: Write in a casual, conversational tone - friendly but not overly enthusiastic. Keep it natural and authentic\n\n";
		$prompt .= "FORMATTING RULES:\n";
		$prompt .= "- NEVER use emojis in any content (headlines, bullets, descriptions, or meta)\n";
		$prompt .= "- Keep the tone friendly and casual, not overly emotional or dramatic\n";
		$prompt .= "- Avoid exclamation marks unless absolutely necessary\n";
		$prompt .= "- Write like you're recommending a product to a friend\n\n";
		$prompt .= "Product Title: " . $title . "\n";
		$prompt .= "Basic Info: " . ( ! empty( $basic_description ) ? $basic_description : 'No additional info provided' ) . "\n\n";
		$prompt .= "Generate ONLY the following (leave others as empty string):\n";
		$prompt .= implode( "\n", $generate_instructions ) . $inspiration_note . $keywords_note . $feedback_note . "\n\n";
		$prompt .= "Format as JSON:\n";
		$prompt .= "{\n";
		$prompt .= '  "headline": "' . ( $options['generate_headline'] ? '...' : '' ) . "\",\n";
		$prompt .= '  "description": "' . ( $options['generate_description'] ? '...' : '' ) . "\",\n";
		$prompt .= '  "metaDescription": "' . ( $options['generate_meta'] ? '...' : '' ) . "\"\n";
		$prompt .= '}';

		// Make API request to OpenAI
		$response = wp_remote_post(
			$this->api_endpoint,
			array(
				'timeout' => 30,
				'headers' => array(
					'Content-Type'  => 'application/json',
					'Authorization' => 'Bearer ' . $this->api_key,
				),
				'body'    => wp_json_encode(
					array(
						'model'           => 'gpt-4o-mini',
						'messages'        => array(
							array(
								'role'    => 'user',
								'content' => $prompt,
							),
						),
						'response_format' => array(
							'type' => 'json_object',
						),
						'temperature'     => 0.7,
					)
				),
			)
		);

		// Check for errors
		if ( is_wp_error( $response ) ) {
			error_log( 'WC AI Descriptions: OpenAI API request failed - ' . $response->get_error_message() );
			return new WP_Error(
				'api_request_failed',
				sprintf(
					/* translators: %s: Error message */
					__( 'Failed to connect to OpenAI API: %s', 'wc-ai-descriptions' ),
					$response->get_error_message()
				)
			);
		}

		$response_code = wp_remote_retrieve_response_code( $response );
		$response_body = wp_remote_retrieve_body( $response );

		// Log the response for debugging
		error_log( 'WC AI Descriptions: OpenAI API response code: ' . $response_code );

		if ( 200 !== $response_code ) {
			error_log( 'WC AI Descriptions: OpenAI API error response: ' . $response_body );
			return new WP_Error(
				'api_error',
				sprintf(
					/* translators: %d: HTTP response code */
					__( 'OpenAI API returned an error (HTTP %d). Please check your API key and try again.', 'wc-ai-descriptions' ),
					$response_code
				)
			);
		}

		// Parse the response
		$data = json_decode( $response_body, true );

		if ( ! isset( $data['choices'][0]['message']['content'] ) ) {
			error_log( 'WC AI Descriptions: Invalid OpenAI API response format: ' . $response_body );
			return new WP_Error(
				'invalid_response',
				__( 'Received invalid response from OpenAI API.', 'wc-ai-descriptions' )
			);
		}

		// Parse the JSON content from OpenAI
		$content = json_decode( $data['choices'][0]['message']['content'], true );

		if ( ! $content ) {
			error_log( 'WC AI Descriptions: Failed to parse OpenAI JSON response: ' . $data['choices'][0]['message']['content'] );
			// Return fallback content
			return array(
				'headline'        => $options['generate_headline'] ? $title : '',
				'description'     => $options['generate_description'] ? ( ! empty( $basic_description ) ? $basic_description : 'A great product you\'ll love!' ) : '',
				'metaDescription' => $options['generate_meta'] ? $title : '',
			);
		}

		// Ensure all fields exist with proper defaults
		$result = array(
			'headline'        => isset( $content['headline'] ) ? $content['headline'] : '',
			'description'     => isset( $content['description'] ) ? $content['description'] : '',
			'metaDescription' => isset( $content['metaDescription'] ) ? $content['metaDescription'] : '',
		);

		return $result;
	}
}
