// Centralized error handling

/**
 * Fetch wrapper with comprehensive error handling
 */
export async function fetchWithErrorHandling(url, options = {}) {
    try {
        const res = await fetch(url, options);

        if (!res.ok) {
            const error = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
            throw new Error(error.message || `HTTP ${res.status}: ${res.statusText}`);
        }

        return await res.json();
    } catch (error) {
        console.error('API Error:', error);

        // Network error
        if (error.message === 'Failed to fetch') {
            showUserFriendlyError('Network error. Please check your connection.');
        } else {
            showUserFriendlyError(error.message);
        }

        throw error;
    }
}

/**
 * Show user-friendly error message
 */
export function showUserFriendlyError(message) {
    showToast(message, 'error');
}

/**
 * Show success message
 */
export function showSuccess(message) {
    showToast(message, 'success');
}

/**
 * Toast notification system
 */
export function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    const bgColor = {
        success: 'bg-gradient-to-r from-green-500 to-emerald-500',
        error: 'bg-gradient-to-r from-red-500 to-rose-500',
        info: 'bg-gradient-to-r from-blue-500 to-indigo-500',
        warning: 'bg-gradient-to-r from-amber-500 to-orange-500'
    }[type] || 'bg-blue-500';

    toast.className = `fixed top-4 right-4 px-6 py-4 rounded-xl shadow-2xl z-[9999] 
        ${bgColor} text-white font-semibold flex items-center space-x-3
        transform transition-all duration-300 ease-out animate-slide-in-right`;

    const icon = {
        success: '✓',
        error: '✕',
        info: 'ⓘ',
        warning: '⚠'
    }[type] || 'ⓘ';

    toast.innerHTML = `
        <span class="text-2xl">${icon}</span>
        <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // Animate out and remove
    setTimeout(() => {
        toast.style.transform = 'translateX(400px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Log errors to monitoring service (placeholder for Sentry, etc.)
 */
export function logError(error, context = {}) {
    console.error('Error logged:', error, context);
    // TODO: Send to error monitoring service
    // Example: Sentry.captureException(error, { extra: context });
}
