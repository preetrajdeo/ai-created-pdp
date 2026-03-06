<?php
/**
 * AJAX Handler Class
 *
 * Handles AJAX requests for AI description generation
 *
 * @package WC_AI_Descriptions
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

/**
 * AJAX Class
 */
class WC_AI_Descriptions_AJAX {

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
		add_action( 'wp_ajax_wc_ai_generate_description', array( $this, 'generate_description' ) );
	}

	/**
	 * Generate AI description via AJAX
	 */
	public function generate_description() {
		// Verify nonce for security
		if ( ! check_ajax_referer( 'wc_ai_generate_description', 'nonce', false ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'Security check failed. Please refresh the page and try again.', 'wc-ai-descriptions' ),
				),
				403
			);
		}

		// Check user permissions
		if ( ! current_user_can( 'edit_products' ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'You do not have permission to perform this action.', 'wc-ai-descriptions' ),
				),
				403
			);
		}

		// Get and sanitize input data
		$product_id = isset( $_POST['product_id'] ) ? absint( $_POST['product_id'] ) : 0;
		$product_info = isset( $_POST['product_info'] ) ? sanitize_textarea_field( wp_unslash( $_POST['product_info'] ) ) : '';

		// Sanitize URLs
		$headline_url = isset( $_POST['headline_inspiration_url'] ) ? esc_url_raw( wp_unslash( $_POST['headline_inspiration_url'] ) ) : '';
		$description_url = isset( $_POST['description_inspiration_url'] ) ? esc_url_raw( wp_unslash( $_POST['description_inspiration_url'] ) ) : '';
		$meta_url = isset( $_POST['meta_inspiration_url'] ) ? esc_url_raw( wp_unslash( $_POST['meta_inspiration_url'] ) ) : '';

		// Get checkboxes (boolean values)
		$generate_headline = isset( $_POST['generate_headline'] ) && '1' === $_POST['generate_headline'];
		$generate_description = isset( $_POST['generate_description'] ) && '1' === $_POST['generate_description'];
		$generate_meta = isset( $_POST['generate_meta'] ) && '1' === $_POST['generate_meta'];

		// Validate at least one option is selected
		if ( ! $generate_headline && ! $generate_description && ! $generate_meta ) {
			wp_send_json_error(
				array(
					'message' => __( 'Please select at least one option to generate.', 'wc-ai-descriptions' ),
				),
				400
			);
		}

		// Get product title
		$product_title = '';
		if ( $product_id > 0 ) {
			$product = wc_get_product( $product_id );
			if ( $product ) {
				$product_title = $product->get_name();
			}
		}

		// If no title from product, use a default
		if ( empty( $product_title ) ) {
			$product_title = __( 'New Product', 'wc-ai-descriptions' );
		}

		// Save meta data for future use
		if ( $product_id > 0 ) {
			update_post_meta( $product_id, '_wc_ai_product_info', $product_info );
			update_post_meta( $product_id, '_wc_ai_headline_inspiration_url', $headline_url );
			update_post_meta( $product_id, '_wc_ai_description_inspiration_url', $description_url );
			update_post_meta( $product_id, '_wc_ai_meta_inspiration_url', $meta_url );
		}

		// Check if this is a refinement request with feedback
		$feedback = isset( $_POST['feedback'] ) ? sanitize_textarea_field( wp_unslash( $_POST['feedback'] ) ) : '';
		$current_content = isset( $_POST['current_content'] ) ? wp_unslash( $_POST['current_content'] ) : '';

		// Prepare options for OpenAI
		$options = array(
			'generate_headline'           => $generate_headline,
			'generate_description'        => $generate_description,
			'generate_meta'               => $generate_meta,
			'headline_inspiration_url'    => $headline_url,
			'description_inspiration_url' => $description_url,
			'meta_inspiration_url'        => $meta_url,
			'feedback'                    => $feedback,
			'current_content'             => $current_content,
		);

		// Initialize OpenAI class
		$openai = new WC_AI_Descriptions_OpenAI();

		// Generate content
		$result = $openai->enhance_description( $product_title, $product_info, $options );

		// Check for errors
		if ( is_wp_error( $result ) ) {
			wp_send_json_error(
				array(
					'message' => $result->get_error_message(),
				),
				500
			);
		}

		// Return success with generated content
		wp_send_json_success(
			array(
				'message'     => __( 'Content generated successfully!', 'wc-ai-descriptions' ),
				'content'     => $result,
				'product_id'  => $product_id,
			)
		);
	}
}
