// Environment configuration
const config = {
    development: {
        API_URL: 'http://localhost:5000/api',
        APP_NAME: 'Sagar Common Platform',
        DEBUG: true
    },
    production: {
        API_URL: window.ENV?.API_URL || '/api',
        APP_NAME: 'Sagar Common Platform',
        DEBUG: false
    }
};

// Detect environment
const ENV = window.location.hostname === 'localhost' ? 'development' : 'production';

// Export configuration
export const API_URL = config[ENV].API_URL;
export const APP_NAME = config[ENV].APP_NAME;
export const DEBUG = config[ENV].DEBUG;

// Helper to log only in development
export function devLog(...args) {
    if (DEBUG) {
        console.log('[DEV]', ...args);
    }
}
