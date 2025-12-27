// Notification functions

/**
 * Mark all notifications as read
 */
async function markAllNotificationsAsRead() {
    if (!currentUserProfile) return;

    try {
        const res = await fetch(`${API_URL}/notifications/mark-all-read`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ userId: currentUserProfile.id })
        });

        if (res.ok) {
            // Update local state
            userNotifications.forEach(n => n.read = true);

            // Update UI
            const badge = document.getElementById('notification-badge');
            if (badge) badge.classList.add('hidden');

            // Re-render notifications panel
            renderNotificationsPanel();

            showToast('All notifications marked as read', 'success');
        } else {
            throw new Error('Failed to mark notifications as read');
        }
    } catch (error) {
        console.error('Error marking notifications as read:', error);
        showToast('Failed to mark notifications as read', 'error');
    }
}

/**
 * Render the notifications dropdown panel
 */
function renderNotificationsPanel() {
    const panel = document.getElementById('notifications-panel');
    if (!panel) return;

    const unreadCount = userNotifications.filter(n => !n.read).length;

    if (userNotifications.length === 0) {
        panel.innerHTML = `
            <div class="p-4 text-center text-slate-500">
                <svg class="w-12 h-12 mx-auto mb-2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p class="text-sm">No notifications yet</p>
            </div>
        `;
        return;
    }

    const headerHTML = `
        <div class="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <h3 class="font-bold text-slate-800">Notifications</h3>
            ${unreadCount > 0 ? `
                <button onclick="markAllNotificationsAsRead()" 
                    class="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors">
                    Mark all as read
                </button>
            ` : ''}
        </div>
    `;

    const notificationsHTML = userNotifications.slice(0, 10).map(notification => {
        const timeAgo = getTimeAgo(new Date(notification.createdAt));
        const unreadClass = notification.read ? 'bg-white' : 'bg-blue-50';
        const unreadIndicator = notification.read ? '' : '<div class="w-2 h-2 bg-indigo-600 rounded-full"></div>';

        return `
            <div class="${unreadClass} p-3 border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors">
                <div class="flex items-start space-x-2">
                    ${unreadIndicator}
                    <div class="flex-1">
                        <p class="text-sm text-slate-800">${notification.message || 'New notification'}</p>
                        <p class="text-xs text-slate-500 mt-1">${timeAgo}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    panel.innerHTML = headerHTML + `<div class="max-h-96 overflow-y-auto">${notificationsHTML}</div>`;
}

/**
 * Helper to get time ago string
 */
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
}
