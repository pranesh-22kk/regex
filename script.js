/**
 * Email Validator Pro - JavaScript Logic
 * Advanced regex-based email validation with modern features
 */

class EmailValidator {
    constructor() {
        // Default regex pattern for email validation
        this.defaultRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        
        // Validation history storage
        this.validationHistory = this.loadHistory();
        
        // Statistics
        this.stats = {
            totalValidated: 0,
            validCount: 0,
            invalidCount: 0
        };
        
        this.initializeEventListeners();
        this.updateStatistics();
        this.renderHistory();
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        // Single email validation
        const emailInput = document.getElementById('emailInput');
        emailInput.addEventListener('input', this.debounce(this.validateSingleEmail.bind(this), 300));
        emailInput.addEventListener('blur', this.validateSingleEmail.bind(this));

        // Bulk email validation
        const validateBulkBtn = document.getElementById('validateBulk');
        validateBulkBtn.addEventListener('click', this.validateBulkEmails.bind(this));

        // Regex pattern tester
        const regexPattern = document.getElementById('regexPattern');
        const testEmail = document.getElementById('testEmail');
        
        regexPattern.addEventListener('input', this.debounce(this.testRegexPattern.bind(this), 300));
        testEmail.addEventListener('input', this.debounce(this.testRegexPattern.bind(this), 300));

        // Clear history
        const clearHistoryBtn = document.getElementById('clearHistory');
        clearHistoryBtn.addEventListener('click', this.clearHistory.bind(this));

        // Add keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyboardShortcuts.bind(this));
    }

    /**
     * Debounce function to limit API calls
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Validate a single email address
     */
    validateSingleEmail() {
        const emailInput = document.getElementById('emailInput');
        const resultDiv = document.getElementById('validationResult');
        const statusIcon = document.getElementById('inputStatus');
        
        const email = emailInput.value.trim();
        
        if (!email) {
            resultDiv.style.display = 'none';
            statusIcon.innerHTML = '';
            return;
        }

        // Show loading state
        statusIcon.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
        
        setTimeout(() => {
            const isValid = this.validateEmail(email);
            this.displaySingleResult(email, isValid, resultDiv, statusIcon);
            this.addToHistory(email, isValid);
            this.updateStatistics();
        }, 200);
    }

    /**
     * Display single validation result
     */
    displaySingleResult(email, isValid, resultDiv, statusIcon) {
        resultDiv.className = `validation-result ${isValid ? 'valid' : 'invalid'}`;
        resultDiv.style.display = 'block';
        
        // Add shake animation for invalid input, success ripple for valid
        const inputWrapper = document.querySelector('.input-wrapper');
        if (!isValid) {
            inputWrapper.classList.add('shake');
            setTimeout(() => {
                inputWrapper.classList.remove('shake');
            }, 500);
        } else {
            inputWrapper.classList.add('success');
            setTimeout(() => {
                inputWrapper.classList.remove('success');
            }, 600);
        }
        
        if (isValid) {
            resultDiv.innerHTML = `
                <i class="fas fa-check-circle"></i>
                <strong>Valid Email!</strong> The email address "${email}" is properly formatted.
            `;
            statusIcon.innerHTML = '<i class="fas fa-check-circle" style="color: #38a169;"></i>';
        } else {
            const issues = this.getValidationIssues(email);
            resultDiv.innerHTML = `
                <i class="fas fa-exclamation-circle"></i>
                <strong>Invalid Email!</strong> The email address "${email}" has formatting issues:
                <ul style="margin-top: 0.5rem; margin-left: 1.5rem;">
                    ${issues.map(issue => `<li>${issue}</li>`).join('')}
                </ul>
            `;
            statusIcon.innerHTML = '<i class="fas fa-times-circle" style="color: #e53e3e;"></i>';
        }
    }

    /**
     * Validate bulk emails
     */
    validateBulkEmails() {
        const bulkTextarea = document.getElementById('bulkEmails');
        const resultsDiv = document.getElementById('bulkResults');
        const validateBtn = document.getElementById('validateBulk');
        
        const emailsText = bulkTextarea.value.trim();
        
        if (!emailsText) {
            this.showNotification('Please enter some email addresses to validate.', 'warning');
            return;
        }

        // Show loading state
        validateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Validating...';
        validateBtn.disabled = true;

        setTimeout(() => {
            const emails = emailsText.split('\n')
                .map(email => email.trim())
                .filter(email => email.length > 0);

            const results = emails.map(email => ({
                email,
                isValid: this.validateEmail(email)
            }));

            this.displayBulkResults(results, resultsDiv);
            
            // Add to history
            results.forEach(result => {
                this.addToHistory(result.email, result.isValid);
            });
            
            this.updateStatistics();

            // Reset button
            validateBtn.innerHTML = '<i class="fas fa-check-double"></i> Validate All Emails';
            validateBtn.disabled = false;

            // Show summary notification
            const validCount = results.filter(r => r.isValid).length;
            const totalCount = results.length;
            this.showNotification(
                `Validation complete! ${validCount}/${totalCount} emails are valid.`,
                validCount === totalCount ? 'success' : 'info'
            );
        }, 500);
    }

    /**
     * Display bulk validation results
     */
    displayBulkResults(results, container) {
        if (results.length === 0) {
            container.innerHTML = '<p>No emails to validate.</p>';
            return;
        }

        const html = results.map(result => `
            <div class="bulk-result-item ${result.isValid ? 'valid' : 'invalid'}">
                <span class="bulk-result-email">${this.escapeHtml(result.email)}</span>
                <span class="bulk-result-status">
                    <i class="fas fa-${result.isValid ? 'check' : 'times'}"></i>
                    ${result.isValid ? 'Valid' : 'Invalid'}
                </span>
            </div>
        `).join('');

        container.innerHTML = html;
        container.classList.add('fade-in');
    }

    /**
     * Test custom regex pattern
     */
    testRegexPattern() {
        const patternInput = document.getElementById('regexPattern');
        const testEmailInput = document.getElementById('testEmail');
        const resultDiv = document.getElementById('regexResult');
        
        const pattern = patternInput.value.trim();
        const testEmail = testEmailInput.value.trim();
        
        if (!pattern || !testEmail) {
            resultDiv.style.display = 'none';
            return;
        }

        try {
            const regex = new RegExp(pattern);
            const matches = regex.test(testEmail);
            
            resultDiv.className = `regex-result ${matches ? 'match' : 'no-match'}`;
            resultDiv.style.display = 'block';
            
            if (matches) {
                resultDiv.innerHTML = `
                    <i class="fas fa-check-circle"></i>
                    <strong>Pattern Match!</strong> The email "${testEmail}" matches your regex pattern.
                `;
            } else {
                resultDiv.innerHTML = `
                    <i class="fas fa-times-circle"></i>
                    <strong>No Match!</strong> The email "${testEmail}" does not match your regex pattern.
                `;
            }
        } catch (error) {
            resultDiv.className = 'regex-result no-match';
            resultDiv.style.display = 'block';
            resultDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle"></i>
                <strong>Invalid Regex!</strong> There's an error in your regex pattern: ${error.message}
            `;
        }
    }

    /**
     * Core email validation function
     */
    validateEmail(email) {
        if (!email || typeof email !== 'string') {
            return false;
        }

        // Trim whitespace
        email = email.trim();
        
        // Basic length check
        if (email.length < 3 || email.length > 254) {
            return false;
        }

        // Check for single @ symbol
        const atSymbols = email.split('@').length - 1;
        if (atSymbols !== 1) {
            return false;
        }

        // Use regex validation
        return this.defaultRegex.test(email);
    }

    /**
     * Get detailed validation issues for better user feedback
     */
    getValidationIssues(email) {
        const issues = [];
        
        if (!email) {
            issues.push('Email address is required');
            return issues;
        }

        if (email.length < 3) {
            issues.push('Email address is too short');
        }

        if (email.length > 254) {
            issues.push('Email address is too long (max 254 characters)');
        }

        const atSymbols = email.split('@').length - 1;
        if (atSymbols === 0) {
            issues.push('Missing @ symbol');
        } else if (atSymbols > 1) {
            issues.push('Multiple @ symbols found');
        }

        if (!email.includes('.')) {
            issues.push('Missing domain extension (e.g., .com, .org)');
        }

        if (email.startsWith('.') || email.endsWith('.')) {
            issues.push('Cannot start or end with a period');
        }

        if (email.includes('..')) {
            issues.push('Consecutive periods are not allowed');
        }

        if (email.startsWith('@') || email.endsWith('@')) {
            issues.push('Cannot start or end with @ symbol');
        }

        const [localPart, domain] = email.split('@');
        
        if (localPart && localPart.length === 0) {
            issues.push('Local part (before @) cannot be empty');
        }

        if (domain && domain.length === 0) {
            issues.push('Domain part (after @) cannot be empty');
        }

        if (domain && !domain.includes('.')) {
            issues.push('Domain must contain at least one period');
        }

        const invalidChars = email.match(/[^a-zA-Z0-9._%+-@]/g);
        if (invalidChars) {
            issues.push(`Invalid characters found: ${[...new Set(invalidChars)].join(', ')}`);
        }

        return issues;
    }

    /**
     * Add validation to history
     */
    addToHistory(email, isValid) {
        const historyItem = {
            email,
            isValid,
            timestamp: new Date().toISOString(),
            id: Date.now() + Math.random()
        };

        this.validationHistory.unshift(historyItem);
        
        // Keep only last 100 items
        if (this.validationHistory.length > 100) {
            this.validationHistory = this.validationHistory.slice(0, 100);
        }

        this.saveHistory();
        this.renderHistory();
    }

    /**
     * Update statistics display
     */
    updateStatistics() {
        const totalValidated = this.validationHistory.length;
        const validCount = this.validationHistory.filter(item => item.isValid).length;
        const invalidCount = totalValidated - validCount;
        const successRate = totalValidated > 0 ? Math.round((validCount / totalValidated) * 100) : 0;

        document.getElementById('totalValidated').textContent = totalValidated;
        document.getElementById('validCount').textContent = validCount;
        document.getElementById('invalidCount').textContent = invalidCount;
        document.getElementById('successRate').textContent = `${successRate}%`;
    }

    /**
     * Render validation history
     */
    renderHistory() {
        const historyList = document.getElementById('historyList');
        
        if (this.validationHistory.length === 0) {
            historyList.innerHTML = `
                <div class="empty-history">
                    <i class="fas fa-inbox"></i>
                    <p>No validation history yet. Start validating emails to see results here.</p>
                </div>
            `;
            return;
        }

        const html = this.validationHistory.map(item => `
            <div class="history-item">
                <span class="history-email">${this.escapeHtml(item.email)}</span>
                <span class="history-status ${item.isValid ? 'valid' : 'invalid'}">
                    <i class="fas fa-${item.isValid ? 'check' : 'times'}"></i>
                    ${item.isValid ? 'Valid' : 'Invalid'}
                </span>
                <span class="history-time">${this.formatTime(item.timestamp)}</span>
            </div>
        `).join('');

        historyList.innerHTML = html;
    }

    /**
     * Clear validation history
     */
    clearHistory() {
        if (this.validationHistory.length === 0) {
            this.showNotification('History is already empty.', 'info');
            return;
        }

        if (confirm('Are you sure you want to clear all validation history?')) {
            this.validationHistory = [];
            this.saveHistory();
            this.renderHistory();
            this.updateStatistics();
            this.showNotification('Validation history cleared successfully.', 'success');
        }
    }

    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(event) {
        // Ctrl/Cmd + Enter to validate bulk emails
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            if (document.activeElement === document.getElementById('bulkEmails')) {
                event.preventDefault();
                this.validateBulkEmails();
            }
        }

        // Escape to clear current validation
        if (event.key === 'Escape') {
            document.getElementById('emailInput').value = '';
            document.getElementById('validationResult').style.display = 'none';
            document.getElementById('inputStatus').innerHTML = '';
        }
    }

    /**
     * Show notification to user
     */
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add styles for notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem 1.5rem',
            borderRadius: '8px',
            backgroundColor: this.getNotificationColor(type),
            color: 'white',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: '10000',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            maxWidth: '400px',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease'
        });

        // Style close button
        const closeBtn = notification.querySelector('.notification-close');
        Object.assign(closeBtn.style, {
            background: 'none',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            marginLeft: 'auto',
            padding: '0.25rem'
        });

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 10);

        // Auto-remove after 5 seconds
        const autoRemove = setTimeout(() => {
            this.removeNotification(notification);
        }, 5000);

        // Manual close
        closeBtn.addEventListener('click', () => {
            clearTimeout(autoRemove);
            this.removeNotification(notification);
        });
    }

    /**
     * Remove notification with animation
     */
    removeNotification(notification) {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    /**
     * Get notification icon based on type
     */
    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    /**
     * Get notification color based on type
     */
    getNotificationColor(type) {
        const colors = {
            success: '#38a169',
            error: '#e53e3e',
            warning: '#d69e2e',
            info: '#3182ce'
        };
        return colors[type] || '#3182ce';
    }

    /**
     * Format timestamp for display
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) { // Less than 1 minute
            return 'Just now';
        } else if (diff < 3600000) { // Less than 1 hour
            return `${Math.floor(diff / 60000)}m ago`;
        } else if (diff < 86400000) { // Less than 1 day
            return `${Math.floor(diff / 3600000)}h ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Save history to localStorage
     */
    saveHistory() {
        try {
            localStorage.setItem('emailValidatorHistory', JSON.stringify(this.validationHistory));
        } catch (error) {
            console.warn('Could not save validation history:', error);
        }
    }

    /**
     * Load history from localStorage
     */
    loadHistory() {
        try {
            const saved = localStorage.getItem('emailValidatorHistory');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.warn('Could not load validation history:', error);
            return [];
        }
    }
}

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the email validator
    const validator = new EmailValidator();
    
    // Add some example animations and interactions
    const sections = document.querySelectorAll('.validation-section');
    
    // Intersection Observer for scroll animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    sections.forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(section);
    });

    // Add smooth scroll to top functionality
    const scrollToTop = document.createElement('button');
    scrollToTop.innerHTML = '<i class="fas fa-arrow-up"></i>';
    scrollToTop.className = 'scroll-to-top';
    
    Object.assign(scrollToTop.style, {
        position: 'fixed',
        bottom: '30px',
        right: '30px',
        width: '50px',
        height: '50px',
        borderRadius: '50%',
        backgroundColor: '#667eea',
        color: 'white',
        border: 'none',
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
        display: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'all 0.3s ease',
        zIndex: '1000'
    });

    document.body.appendChild(scrollToTop);

    // Show/hide scroll to top button
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            scrollToTop.style.display = 'flex';
        } else {
            scrollToTop.style.display = 'none';
        }
    });

    // Scroll to top functionality
    scrollToTop.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });

    // Add hover effects for buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        btn.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });

    // Add typing sound effect simulation (visual feedback)
    const inputs = document.querySelectorAll('.email-input, .regex-input, .bulk-textarea');
    inputs.forEach(input => {
        input.addEventListener('input', function(e) {
            // Add a subtle flash effect when typing
            this.style.transition = 'none';
            this.style.backgroundColor = 'rgba(34, 197, 94, 0.05)';
            setTimeout(() => {
                this.style.transition = 'all 0.3s ease';
                this.style.backgroundColor = this.matches(':focus') ? 'white' : '#f7fafc';
            }, 50);
        });
    });

    // Add character counter for email input
    const emailInput = document.getElementById('emailInput');
    const inputWrapper = emailInput.closest('.input-wrapper');
    const charCounter = document.createElement('div');
    charCounter.style.cssText = `
        position: absolute;
        bottom: -25px;
        right: 0;
        font-size: 0.75rem;
        color: #94a3b8;
        font-weight: 500;
    `;
    inputWrapper.style.position = 'relative';
    inputWrapper.appendChild(charCounter);

    emailInput.addEventListener('input', function() {
        const length = this.value.length;
        const maxLength = 254;
        charCounter.textContent = `${length}/${maxLength}`;
        charCounter.style.color = length > maxLength ? '#e53e3e' : '#94a3b8';
    });

    console.log('📧 Email Validator Pro initialized successfully!');
    console.log('🎯 Features: Real-time validation, bulk processing, regex testing, history tracking');
    console.log('⚡ Performance: Debounced inputs, local storage, responsive design');
    console.log('✨ Enhanced: Green text, smooth animations, visual feedback');
});