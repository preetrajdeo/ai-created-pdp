<?php
/**
 * Plugin Name: WooCommerce AI Product Descriptions
 * Plugin URI: https://example.com/woocommerce-ai-descriptions
 * Description: Generate AI-powered product descriptions directly from the WooCommerce product edit page using OpenAI GPT-4.
 * Version: 1.2.0
 * Author: Your Name
 * Author URI: https://example.com
 * Text Domain: wc-ai-descriptions
 * Domain Path: /languages
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * WC requires at least: 5.0
 * WC tested up to: 8.0
 *
 * @package WC_AI_Descriptions
 */

if ( ! defined( 'ABSPATH' )) {
	exit; // Exit if accessed directly
}

// Define plugin constants
define( 'WC_AI_DESC_VERSION', '1.2.0' );
define( 'WC_AI_DESC_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'WC_AI_DESC_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

/**
 * Main Plugin Class
 */
class WC_AI_Descriptions {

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
	 * Initialize the plugin
	 */
	private function __construct() {
		// Check if WooCommerce is active
		if ( ! in_array( 'woocommerce/woocommerce.php', apply_filters( 'active_plugins', get_option( 'active_plugins' ) ) ) ) {
			return;
		}

		$this->includes();
		$this->init_hooks();
	}

	/**
	 * Include required files
	 */
	private function includes() {
		require_once WC_AI_DESC_PLUGIN_DIR . 'includes/class-admin.php';
		require_once WC_AI_DESC_PLUGIN_DIR . 'includes/class-ajax.php';
		require_once WC_AI_DESC_PLUGIN_DIR . 'includes/class-openai.php';
	}

	/**
	 * Initialize hooks
	 */
	private function init_hooks() {
		// Initialize admin class
		WC_AI_Descriptions_Admin::get_instance();

		// Initialize AJAX class
		WC_AI_Descriptions_AJAX::get_instance();
	}
}

/**
 * Initialize the plugin
 */
function wc_ai_descriptions_init() {
	return WC_AI_Descriptions::get_instance();
}

add_action( 'plugins_loaded', 'wc_ai_descriptions_init' );
