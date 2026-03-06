<?php
/**
 * Admin Class
 *
 * Handles the admin interface for AI description generation
 *
 * @package WC_AI_Descriptions
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

/**
 * Admin Class
 */
class WC_AI_Descriptions_Admin {

	/**
	 * Instance of this class
	 *
	 * @var object
	 */
	protected static $instance = null;

	/**
	 * Return an instance of this class
	 *
	 * @return object A single instance of this class
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Initialize the class
	 */
	private function __construct() {
		add_action( 'add_meta_boxes', array( $this, 'add_meta_box' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
	}

	/**
	 * Add meta box to product edit page
	 */
	public function add_meta_box() {
		add_meta_box(
			'wc_ai_description_generator',
			__( 'AI Description Generator', 'wc-ai-descriptions' ),
			array( $this, 'render_meta_box' ),
			'product',
			'normal',
			'high'
		);
	}

	/**
	 * Render the meta box content
	 *
	 * @param WP_Post $post The post object.
	 */
	public function render_meta_box( $post ) {
		// Add nonce for security
		wp_nonce_field( 'wc_ai_generate_description', 'wc_ai_description_nonce' );

		// Get existing values if any
		$product_info = get_post_meta( $post->ID, '_wc_ai_product_info', true );
		$headline_url = get_post_meta( $post->ID, '_wc_ai_headline_inspiration_url', true );
		$bullets_url = get_post_meta( $post->ID, '_wc_ai_bullets_inspiration_url', true );
		$description_url = get_post_meta( $post->ID, '_wc_ai_description_inspiration_url', true );
		$meta_url = get_post_meta( $post->ID, '_wc_ai_meta_inspiration_url', true );
		?>
		<div class="wc-ai-description-generator">
			<div class="wc-ai-form-section">
				<h3><?php esc_html_e( 'Product Information', 'wc-ai-descriptions' ); ?></h3>
				<p class="description">
					<?php esc_html_e( 'Describe your product and optionally include keywords to ensure they appear in the generated copy.', 'wc-ai-descriptions' ); ?>
				</p>

				<label for="wc_ai_product_info">
					<strong><?php esc_html_e( 'Product Details:', 'wc-ai-descriptions' ); ?></strong>
				</label>
				<textarea
					id="wc_ai_product_info"
					name="wc_ai_product_info"
					rows="5"
					class="large-text"
					placeholder="<?php esc_attr_e( 'Example: Write copy for a pink bag with long handles and deep containers. Perfect for everyday use.\n\nKeywords: pink, small handbag, clean design, deep containers', 'wc-ai-descriptions' ); ?>"
				><?php echo esc_textarea( $product_info ); ?></textarea>
			</div>

			<div class="wc-ai-form-section">
				<h3><?php esc_html_e( 'Inspiration URLs (Optional)', 'wc-ai-descriptions' ); ?></h3>
				<p class="description">
					<?php esc_html_e( 'Provide URLs to reference for writing style and tone. Each URL is specific to its element.', 'wc-ai-descriptions' ); ?>
				</p>

				<div class="wc-ai-url-inputs">
					<div class="wc-ai-url-field">
						<label for="wc_ai_headline_inspiration_url">
							<?php esc_html_e( 'Headline Inspiration URL:', 'wc-ai-descriptions' ); ?>
						</label>
						<input
							type="url"
							id="wc_ai_headline_inspiration_url"
							name="wc_ai_headline_inspiration_url"
							value="<?php echo esc_url( $headline_url ); ?>"
							class="large-text"
							placeholder="https://example.com/headline-reference"
						/>
					</div>

					<div class="wc-ai-url-field">
						<label for="wc_ai_description_inspiration_url">
							<?php esc_html_e( 'Description Inspiration URL:', 'wc-ai-descriptions' ); ?>
						</label>
						<input
							type="url"
							id="wc_ai_description_inspiration_url"
							name="wc_ai_description_inspiration_url"
							value="<?php echo esc_url( $description_url ); ?>"
							class="large-text"
							placeholder="https://example.com/description-reference"
						/>
					</div>

					<div class="wc-ai-url-field">
						<label for="wc_ai_meta_inspiration_url">
							<?php esc_html_e( 'Meta Description Inspiration URL:', 'wc-ai-descriptions' ); ?>
						</label>
						<input
							type="url"
							id="wc_ai_meta_inspiration_url"
							name="wc_ai_meta_inspiration_url"
							value="<?php echo esc_url( $meta_url ); ?>"
							class="large-text"
							placeholder="https://example.com/meta-reference"
						/>
					</div>
				</div>
			</div>

			<div class="wc-ai-form-section">
				<h3><?php esc_html_e( 'Generate Options', 'wc-ai-descriptions' ); ?></h3>
				<p class="description">
					<?php esc_html_e( 'Select which elements you want to generate with AI. Description includes bullet points automatically.', 'wc-ai-descriptions' ); ?>
				</p>

				<div class="wc-ai-checkboxes">
					<label>
						<input
							type="checkbox"
							id="wc_ai_generate_headline"
							name="wc_ai_generate_headline"
							value="1"
						/>
						<?php esc_html_e( 'Generate Headline (Product Title)', 'wc-ai-descriptions' ); ?>
					</label>

					<label>
						<input
							type="checkbox"
							id="wc_ai_generate_description"
							name="wc_ai_generate_description"
							value="1"
							checked
						/>
						<?php esc_html_e( 'Generate Description (includes bullet points)', 'wc-ai-descriptions' ); ?>
					</label>

					<label>
						<input
							type="checkbox"
							id="wc_ai_generate_meta"
							name="wc_ai_generate_meta"
							value="1"
						/>
						<?php esc_html_e( 'Generate Meta Description (Short Description)', 'wc-ai-descriptions' ); ?>
					</label>
				</div>
			</div>

			<div class="wc-ai-form-section">
				<button
					type="button"
					id="wc_ai_generate_button"
					class="button button-primary button-large"
				>
					<span class="button-text"><?php esc_html_e( 'Generate with AI', 'wc-ai-descriptions' ); ?></span>
					<span class="spinner"></span>
				</button>

				<div id="wc_ai_message" class="wc-ai-message" style="display: none;"></div>
			</div>

			<!-- Preview and Feedback Section (shown after generation) -->
			<div id="wc_ai_preview_section" class="wc-ai-form-section" style="display: none;">
				<h3><?php esc_html_e( 'Generated Content Preview', 'wc-ai-descriptions' ); ?></h3>

				<div id="wc_ai_preview_content" class="wc-ai-preview-box"></div>

				<div class="wc-ai-feedback-section" style="margin-top: 20px;">
					<label for="wc_ai_feedback">
						<strong><?php esc_html_e( 'Refine with Feedback (Optional):', 'wc-ai-descriptions' ); ?></strong>
					</label>
					<p class="description">
						<?php esc_html_e( 'Provide specific feedback to refine the generated copy. Examples: "Make it more technical", "Emphasize durability over style", "Use shorter sentences"', 'wc-ai-descriptions' ); ?>
					</p>
					<textarea
						id="wc_ai_feedback"
						name="wc_ai_feedback"
						rows="3"
						class="large-text"
						placeholder="<?php esc_attr_e( 'Example: Make the tone more professional and emphasize product durability', 'wc-ai-descriptions' ); ?>"
					></textarea>
				</div>

				<div class="wc-ai-action-buttons" style="margin-top: 15px; display: flex; gap: 10px;">
					<button
						type="button"
						id="wc_ai_apply_button"
						class="button button-primary button-large"
					>
						<?php esc_html_e( '✓ Apply to Product', 'wc-ai-descriptions' ); ?>
					</button>
					<button
						type="button"
						id="wc_ai_refine_button"
						class="button button-secondary button-large"
					>
						<span class="button-text"><?php esc_html_e( '🔄 Refine with Feedback', 'wc-ai-descriptions' ); ?></span>
						<span class="spinner"></span>
					</button>
				</div>
			</div>
		</div>
		<?php
	}

	/**
	 * Enqueue admin assets
	 *
	 * @param string $hook The current admin page hook.
	 */
	public function enqueue_admin_assets( $hook ) {
		// Only load on product edit page
		if ( 'post.php' !== $hook && 'post-new.php' !== $hook ) {
			return;
		}

		global $post;
		if ( ! $post || 'product' !== $post->post_type ) {
			return;
		}

		// Enqueue CSS
		wp_enqueue_style(
			'wc-ai-descriptions-admin',
			WC_AI_DESC_PLUGIN_URL . 'assets/css/admin.css',
			array(),
			WC_AI_DESC_VERSION
		);

		// Enqueue JavaScript
		wp_enqueue_script(
			'wc-ai-descriptions-admin',
			WC_AI_DESC_PLUGIN_URL . 'assets/js/admin.js',
			array( 'jquery', 'wp-util' ),
			WC_AI_DESC_VERSION,
			true
		);

		// Localize script with data
		wp_localize_script(
			'wc-ai-descriptions-admin',
			'wcAiDescriptions',
			array(
				'ajaxUrl'    => admin_url( 'admin-ajax.php' ),
				'nonce'      => wp_create_nonce( 'wc_ai_generate_description' ),
				'productId'  => $post->ID,
				'strings'    => array(
					'generating'    => __( 'Generating...', 'wc-ai-descriptions' ),
					'generate'      => __( 'Generate with AI', 'wc-ai-descriptions' ),
					'success'       => __( 'Content generated successfully!', 'wc-ai-descriptions' ),
					'error'         => __( 'Error generating content. Please try again.', 'wc-ai-descriptions' ),
					'emptyInfo'     => __( 'Please provide some product information.', 'wc-ai-descriptions' ),
					'noOptions'     => __( 'Please select at least one option to generate.', 'wc-ai-descriptions' ),
					'apiKeyMissing' => __( 'OpenAI API key is not configured. Please contact the administrator.', 'wc-ai-descriptions' ),
				),
			)
		);
	}
}
