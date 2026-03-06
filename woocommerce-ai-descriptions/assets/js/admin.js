/**
 * WooCommerce AI Descriptions - Admin JavaScript
 *
 * Handles the AJAX interaction, preview, feedback, and auto-filling of product fields
 */

(function($) {
    'use strict';

    /**
     * Main admin object
     */
    const wcAiDescAdmin = {
        // Store current generated content
        currentContent: null,

        /**
         * Initialize
         */
        init: function() {
            this.bindEvents();
        },

        /**
         * Bind events
         */
        bindEvents: function() {
            $('#wc_ai_generate_button').on('click', this.generateContent.bind(this));
            $('#wc_ai_apply_button').on('click', this.applyToProduct.bind(this));
            $('#wc_ai_refine_button').on('click', this.refineWithFeedback.bind(this));
        },

        /**
         * Show loading state
         */
        showLoading: function(buttonId) {
            const $button = $(buttonId);
            $button.prop('disabled', true).addClass('disabled loading');
            $button.find('.spinner').addClass('is-active');
            this.hideMessage();
        },

        /**
         * Hide loading state
         */
        hideLoading: function(buttonId) {
            const $button = $(buttonId);
            $button.prop('disabled', false).removeClass('disabled loading');
            $button.find('.spinner').removeClass('is-active');
        },

        /**
         * Show message
         */
        showMessage: function(message, type) {
            const $message = $('#wc_ai_message');
            $message
                .removeClass('notice-success notice-error')
                .addClass('notice notice-' + type)
                .html('<p>' + message + '</p>')
                .slideDown();
        },

        /**
         * Hide message
         */
        hideMessage: function() {
            $('#wc_ai_message').slideUp();
        },

        /**
         * Validate form data
         */
        validateForm: function(data) {
            // Check if at least one checkbox is selected
            if (!data.generate_headline && !data.generate_description && !data.generate_meta) {
                this.showMessage(wcAiDescriptions.strings.noOptions, 'error');
                return false;
            }

            return true;
        },

        /**
         * Collect form data
         */
        collectFormData: function() {
            return {
                action: 'wc_ai_generate_description',
                nonce: wcAiDescriptions.nonce,
                product_id: wcAiDescriptions.productId,
                product_info: $('#wc_ai_product_info').val() || '',
                headline_inspiration_url: $('#wc_ai_headline_inspiration_url').val() || '',
                description_inspiration_url: $('#wc_ai_description_inspiration_url').val() || '',
                meta_inspiration_url: $('#wc_ai_meta_inspiration_url').val() || '',
                generate_headline: $('#wc_ai_generate_headline').is(':checked') ? '1' : '0',
                generate_description: $('#wc_ai_generate_description').is(':checked') ? '1' : '0',
                generate_meta: $('#wc_ai_generate_meta').is(':checked') ? '1' : '0'
            };
        },

        /**
         * Display preview of generated content
         */
        showPreview: function(content) {
            let previewHtml = '';

            if (content.headline) {
                previewHtml += `
                    <div class="preview-section">
                        <h4>Headline (Product Title):</h4>
                        <div class="preview-headline">${this.escapeHtml(content.headline)}</div>
                    </div>
                `;
            }

            if (content.description) {
                previewHtml += `
                    <div class="preview-section">
                        <h4>Description (with bullets):</h4>
                        <div class="preview-description">${content.description}</div>
                    </div>
                `;
            }

            if (content.metaDescription) {
                previewHtml += `
                    <div class="preview-section">
                        <h4>Meta Description (Short Description):</h4>
                        <div class="preview-meta">${this.escapeHtml(content.metaDescription)}</div>
                    </div>
                `;
            }

            $('#wc_ai_preview_content').html(previewHtml);
            $('#wc_ai_preview_section').slideDown();

            // Clear previous feedback
            $('#wc_ai_feedback').val('');

            // Scroll to preview
            $('html, body').animate({
                scrollTop: $('#wc_ai_preview_section').offset().top - 100
            }, 500);
        },

        /**
         * Auto-fill WooCommerce fields with generated content
         */
        autoFillFields: function(content) {
            // Fill title/headline if generated
            if (content.headline && $('#wc_ai_generate_headline').is(':checked')) {
                $('#title').val(content.headline);
                $('#title').trigger('change');
            }

            // Fill description if generated (already includes bullets as HTML)
            if (content.description && $('#wc_ai_generate_description').is(':checked')) {
                // Set content in WordPress editor
                if (typeof tinymce !== 'undefined' && tinymce.get('content')) {
                    tinymce.get('content').setContent(content.description);
                } else {
                    $('#content').val(content.description);
                }
            }

            // Fill short description (meta description) if generated
            if (content.metaDescription && $('#wc_ai_generate_meta').is(':checked')) {
                if (typeof tinymce !== 'undefined' && tinymce.get('excerpt')) {
                    tinymce.get('excerpt').setContent(content.metaDescription);
                } else {
                    $('#excerpt').val(content.metaDescription);
                }
            }

            // Hide preview section
            $('#wc_ai_preview_section').slideUp();

            // Scroll to top to see the changes
            $('html, body').animate({
                scrollTop: 0
            }, 500);

            // Show success message
            this.showMessage('Content applied to product fields successfully!', 'success');
        },

        /**
         * Apply current content to product
         */
        applyToProduct: function(e) {
            e.preventDefault();
            if (this.currentContent) {
                this.autoFillFields(this.currentContent);
            }
        },

        /**
         * Refine content with user feedback
         */
        refineWithFeedback: function(e) {
            e.preventDefault();

            const feedback = $('#wc_ai_feedback').val().trim();
            if (!feedback) {
                this.showMessage('Please provide feedback to refine the content.', 'error');
                return;
            }

            // Collect form data
            const formData = this.collectFormData();

            // Add feedback and current content to the request
            formData.feedback = feedback;
            formData.current_content = JSON.stringify(this.currentContent);

            // Show loading state
            this.showLoading('#wc_ai_refine_button');

            // Make AJAX request
            $.ajax({
                url: wcAiDescriptions.ajaxUrl,
                type: 'POST',
                data: formData,
                success: (response) => {
                    this.hideLoading('#wc_ai_refine_button');
                    if (response.success && response.data && response.data.content) {
                        // Store new content
                        this.currentContent = response.data.content;
                        // Show updated preview
                        this.showPreview(response.data.content);
                        // Show success message
                        this.showMessage('Content refined based on your feedback!', 'success');
                    } else {
                        const errorMessage = response.data && response.data.message
                            ? response.data.message
                            : wcAiDescriptions.strings.error;
                        this.showMessage(errorMessage, 'error');
                    }
                },
                error: (xhr, status, error) => {
                    this.hideLoading('#wc_ai_refine_button');
                    this.handleError(xhr, status, error);
                }
            });
        },

        /**
         * Generate content via AJAX
         */
        generateContent: function(e) {
            e.preventDefault();

            // Collect form data
            const formData = this.collectFormData();

            // Validate
            if (!this.validateForm(formData)) {
                return;
            }

            // Show loading state
            this.showLoading('#wc_ai_generate_button');

            // Make AJAX request
            $.ajax({
                url: wcAiDescriptions.ajaxUrl,
                type: 'POST',
                data: formData,
                success: this.handleSuccess.bind(this),
                error: this.handleError.bind(this)
            });
        },

        /**
         * Handle successful response
         */
        handleSuccess: function(response) {
            this.hideLoading('#wc_ai_generate_button');

            if (response.success) {
                // Store generated content
                if (response.data && response.data.content) {
                    this.currentContent = response.data.content;
                    // Show preview instead of auto-filling
                    this.showPreview(response.data.content);
                }
            } else {
                // Show error message
                const errorMessage = response.data && response.data.message
                    ? response.data.message
                    : wcAiDescriptions.strings.error;
                this.showMessage(errorMessage, 'error');
            }
        },

        /**
         * Handle error response
         */
        handleError: function(xhr, status, error) {
            console.error('AJAX Error:', status, error);
            console.error('Response:', xhr.responseText);

            let errorMessage = wcAiDescriptions.strings.error;

            // Try to parse error response
            try {
                const response = JSON.parse(xhr.responseText);
                if (response.data && response.data.message) {
                    errorMessage = response.data.message;
                }
            } catch (e) {
                // Use default error message
            }

            // Check for specific error codes
            if (xhr.status === 403) {
                errorMessage = 'Security check failed. Please refresh the page and try again.';
            } else if (xhr.status === 500) {
                errorMessage = 'Server error. Please check your OpenAI API key configuration.';
            }

            this.showMessage(errorMessage, 'error');
        },

        /**
         * Escape HTML to prevent XSS
         */
        escapeHtml: function(text) {
            const map = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            };
            return text.replace(/[&<>"']/g, m => map[m]);
        }
    };

    /**
     * Initialize on document ready
     */
    $(document).ready(function() {
        wcAiDescAdmin.init();
    });

})(jQuery);
