// Input validation utilities

/**
 * Validate email format
 */
export function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

/**
 * Validate password strength
 * Requirements: min 8 chars, at least one uppercase, one number
 */
export function validatePassword(password) {
    if (password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters' };
    }
    if (!/[A-Z]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one uppercase letter' };
    }
    if (!/[0-9]/.test(password)) {
        return { valid: false, message: 'Password must contain at least one number' };
    }
    return { valid: true, message: 'Password is strong' };
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input) {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
}

/**
 * Validate required field
 */
export function validateRequired(value, fieldName = 'Field') {
    if (!value || value.trim() === '') {
        return { valid: false, message: `${fieldName} is required` };
    }
    return { valid: true };
}

/**
 * Validate string length
 */
export function validateLength(value, min, max, fieldName = 'Field') {
    const len = value.length;
    if (len < min) {
        return { valid: false, message: `${fieldName} must be at least ${min} characters` };
    }
    if (max && len > max) {
        return { valid: false, message: `${fieldName} must not exceed ${max} characters` };
    }
    return { valid: true };
}
