// --- API CONFIGURATION ---
// Use dynamic URL detection to work with both localhost and network IP
const API_URL = `${window.location.origin}/api`;

// --- Global State ---
let currentUserProfile = null;
let userNotifications = [];
const converter = new showdown.Converter();
let currentCategoryFilter = 'all';
let currentInstitutionFilter = 'all';
let currentViewFilter = 'active';

// --- Socket.io Connection ---
// Connect to the same origin as the page
const socket = io(window.location.origin);

socket.on('connect', () => {
    console.log('🔌 Connected to server:', socket.id);
});

socket.on('disconnect', () => {
    console.log('🔌 Disconnected from server');
});

// Real-time event listeners
socket.on('post:created', (newPost) => {
    console.log('📨 New post received:', newPost);
    newPost.id = newPost._id;
    allPosts[newPost._id] = newPost;
    filterAndRender();
    renderUpcomingEvents();
    if (currentUserProfile) renderRecommendations(currentUserProfile);
});

socket.on('post:liked', (data) => {
    console.log('❤️ Like update received:', data);
    if (allPosts[data.postId]) {
        allPosts[data.postId].likes = data.likes;
        // Update UI without full re-render
        const likeCountEl = document.getElementById(`like-count-${data.postId}`);
        if (likeCountEl) {
            likeCountEl.textContent = data.likes.length;
        }
    }
});

socket.on('post:commented', (data) => {
    console.log('💬 Comment update received:', data);
    if (allPosts[data.postId]) {
        allPosts[data.postId].comments = data.comments;

        // Update only the comments section without full re-render
        const commentsDiv = document.getElementById(`comments-${data.postId}`);
        if (commentsDiv) {
            if (!commentsDiv.classList.contains('hidden')) {
                // Comments are visible, update them
                updateCommentsSection(data.postId, data.comments);
            } else {
                // Comments are hidden, just update the count
                const commentCountSpan = document.querySelector(`[onclick="toggleComments('${data.postId}')"] span`);
                if (commentCountSpan) {
                    commentCountSpan.textContent = data.comments.length;
                }
            }
        }
    }
});

socket.on('post:deleted', (data) => {
    console.log('🗑️ Post deletion received:', data);
    delete allPosts[data.postId];
    filterAndRender();
    renderUpcomingEvents();
    if (currentUserProfile) renderRecommendations(currentUserProfile);
});

socket.on('post:updated', (updatedPost) => {
    console.log('✏️ Post update received:', updatedPost);
    updatedPost.id = updatedPost._id;
    allPosts[updatedPost._id] = updatedPost;
    filterAndRender();
    renderUpcomingEvents();
    if (currentUserProfile) renderRecommendations(currentUserProfile);
});

socket.on('post:pinned', (data) => {
    console.log('📌 Pin update received:', data);
    if (allPosts[data.postId]) {
        allPosts[data.postId].pinned = data.pinned;
        filterAndRender();
    }
});

socket.on('post:archived', (data) => {
    console.log('📦 Archive update received:', data);
    if (allPosts[data.postId]) {
        allPosts[data.postId].archived = data.archived;
        filterAndRender();
    }
});

// --- Live Data Holders ---
// allPosts is Object map for ID lookup
let allPosts = {};
let allUsersList = []; // Array of user objects
let currentUserFilter = 'all'; // 'all', 'Student', 'Faculty', 'Administrator'
let allInstitutions = [];

// --- TOAST NOTIFICATION SYSTEM ---

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    const bgColor = {
        success: 'bg-gradient-to-r from-green-500 to-emerald-500',
        error: 'bg-gradient-to-r from-red-500 to-rose-500',
        info: 'bg-gradient-to-r from-blue-500 to-indigo-500',
        warning: 'bg-gradient-to-r from-amber-500 to-orange-500'
    }[type] || 'bg-blue-500';

    const icon = {
        success: '✓',
        error: '✕',
        info: 'ⓘ',
        warning: '⚠'
    }[type] || 'ⓘ';

    toast.className = `fixed top-4 right-4 px-6 py-4 rounded-xl shadow-2xl z-[9999] 
        ${bgColor} text-white font-semibold flex items-center space-x-3
        transform transition-all duration-300 ease-out animate-slide-in-right max-w-md`;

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
 * Show loading overlay
 */
function showLoading(show = true) {
    let overlay = document.getElementById('global-loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'global-loading-overlay';
        overlay.className = 'loading-overlay hidden';
        overlay.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(overlay);
    }

    if (show) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

// --- Helper function to convert DB array to Object map (for compatibility) ---
const arrayToObject = (arr, keyField = '_id') => {
    return arr.reduce((acc, item) => {
        // Map _id to id for frontend compatibility if needed
        const id = item[keyField];
        item.id = id;
        acc[id] = item;
        return acc;
    }, {});
};

// --- DOM Elements ---
const authContainer = document.getElementById('auth-container');
const loginView = document.getElementById('login-view');
const signupView = document.getElementById('signup-view');
const mainView = document.getElementById('main-view');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const showSignupBtn = document.getElementById('show-signup');
const showLoginBtn = document.getElementById('show-login');
const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');
const searchInput = document.getElementById('search-input');
const loginButton = document.getElementById('login-button');
const loginLoading = document.getElementById('login-loading');

const logoutButton = document.getElementById('logout-button');
const addPostBtn = document.getElementById('add-post-btn');
const postsFeed = document.getElementById('posts-feed');
const feedLoader = document.getElementById('feed-loader');
const mainHeader = document.getElementById('main-header');
const mainContentArea = document.getElementById('main-content-area');
const postsContainer = document.getElementById('posts-container');
const userManagementPanel = document.getElementById('user-management-panel');
const userSearchInput = document.getElementById('user-search-input');
const recommendationsGrid = document.getElementById('recommendations-grid');
const eventsGrid = document.getElementById('events-grid');
const noPostsMessage = document.getElementById('no-posts');
const postModal = document.getElementById('post-modal');
const postFormModal = document.getElementById('post-form-modal');
const settingsModal = document.getElementById('settings-modal');
const viewUserModal = document.getElementById('view-user-modal');
const notificationBellContainer = document.getElementById('notification-bell-container');
const notificationBadge = document.getElementById('notification-badge');
const notificationsPanel = document.getElementById('notifications-panel');
const filterInstitutionList = document.getElementById('filter-institution-list');
const libraryFilters = document.getElementById('library-filters');
const filterCategoryList = document.getElementById('filter-category-list');
const userInfo = document.getElementById('user-info');
const userAvatarContainer = document.getElementById('user-avatar-container');
const settingsPhotoUpload = document.getElementById('settings-photo-upload');
const settingsPhotoPreview = document.getElementById('settings-photo-preview');
const changePhotoBtn = document.getElementById('change-photo-btn');
const imageViewerModal = document.getElementById('image-viewer-modal');
const closeImageViewerBtn = document.getElementById('close-image-viewer-btn');
const fullScreenImage = document.getElementById('full-screen-image');
const rightSidebar = document.getElementById('right-sidebar');
const instituteManagementPanel = document.getElementById('institute-management-panel');
const addInstituteForm = document.getElementById('add-institute-form');
const institutesTableBody = document.getElementById('institutes-table-body');
const newInstituteNameInput = document.getElementById('new-institute-name');
const photoUploadStatus = document.getElementById('photo-upload-status');
const passwordChangeStatus = document.getElementById('password-change-status');

const forgotPasswordLink = document.getElementById('forgot-password-link');
const forgotPasswordModal = document.getElementById('forgot-password-modal');
const forgotPasswordForm = document.getElementById('forgot-password-form');
const closeForgotPasswordBtn = document.getElementById('close-forgot-password-btn');
const resetStatus = document.getElementById('reset-status');
const addFacultyForm = document.getElementById('add-faculty-form');
const facultyCreationStatus = document.getElementById('faculty-creation-status');

// --- Modal Elements (Lazily or robustly fetched) ---
const closePostFormBtn = document.getElementById('close-post-form-btn');
const closeSettingsModalBtn = document.getElementById('close-settings-modal-btn');
const cancelSettingsBtn = document.getElementById('cancel-settings-btn');

const settingsForm = document.getElementById('settings-form');


// --- AUTHENTICATION ---

async function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const res = await fetch(`${API_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setupUserSession(data.user);
            } else {
                localStorage.removeItem('token');
                showLogin();
            }
        } catch (e) {
            console.error(e);
            showLogin();
        }
    } else {
        showLogin();
    }
}

function showLogin() {
    authContainer.classList.remove('hidden');
    mainView.classList.add('hidden');
    loginView.classList.remove('hidden');
    signupView.classList.add('hidden');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    loginError.classList.add('hidden');
    loginButton.classList.add('login-button-loading');
    loginLoading.classList.add('active');

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('token', data.token);
            setupUserSession(data.user);
        } else {
            loginError.textContent = data.message || "Invalid credentials.";
            loginError.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Login Error:", error);
        loginError.textContent = "Server error. Please try again.";
        loginError.classList.remove('hidden');
    } finally {
        loginButton.classList.remove('login-button-loading');
        loginLoading.classList.remove('active');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const institution = document.getElementById('signup-institution').value;
    const password = document.getElementById('signup-password').value;
    signupError.classList.add('hidden');

    if (!name || !email || !institution || !password) {
        signupError.textContent = 'Please fill all fields.';
        signupError.classList.remove('hidden');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name,
                email,
                password,
                institution,
                role: 'Student', // Default to student
                interests: ["event", "achievement", "circular"]
            })
        });

        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('token', data.token);
            setupUserSession(data.user);
        } else {
            signupError.textContent = data.message || "Signup failed.";
            signupError.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Signup Error:", error);
        signupError.textContent = "Server error. Please try again.";
        signupError.classList.remove('hidden');
    }
}

function handleLogout() {
    localStorage.removeItem('token');
    currentUserProfile = null;
    allPosts = {};
    window.location.reload();
}

// --- DATA FETCHING ---

async function fetchPosts() {
    try {
        // Show Skeleton
        if (Object.keys(allPosts).length === 0) {
            postsFeed.innerHTML = getSkeletonLoaderHTML();
        }

        const res = await fetch(`${API_URL}/posts`);
        const postsArray = await res.json();
        // Convert to map for existing logic compatibility
        allPosts = arrayToObject(postsArray, '_id');

        // Ensure ID is set on the object itself for logic matching
        Object.values(allPosts).forEach(p => p.id = p._id);

        filterAndRender();
        renderUpcomingEvents();
        if (currentUserProfile) renderRecommendations(currentUserProfile);

    } catch (error) {
        console.error("Error fetching posts:", error);
    }
}

async function fetchInstitutions() {
    try {
        const res = await fetch(`${API_URL}/institutions`);
        const insts = await res.json();
        // Store full objects (with _id and name) so we can render table and use ids
        allInstitutions = insts || [];
        populateAllInstitutionDropdowns();
        renderInstitutesTable();
        renderFilters();
        renderInstituteStats();
    } catch (error) {
        console.error("Error fetching institutions:", error);
    }
}

async function fetchUsers() {
    try {
        const res = await fetch(`${API_URL}/auth/users`);
        if (res.ok) {
            allUsersList = await res.json();
            setupUserManagementTabs();
            renderUserTable();
            renderUserStats();
            renderInstituteStats();
            renderInstitutesTable(); // Re-render cards with updated counts from users
        }
    } catch (e) {
        console.error("Error fetching users:", e);
    }
}

function renderUserStats() {
    if (!allUsersList) return;

    const studentCount = allUsersList.filter(u => u.role === 'Student').length;
    const facultyCount = allUsersList.filter(u => u.role === 'Faculty').length;
    const adminCount = allUsersList.filter(u => u.role === 'Administrator').length;

    const statStudent = document.getElementById('stat-student-count');
    const statFaculty = document.getElementById('stat-faculty-count');
    const statAdmin = document.getElementById('stat-admin-count');

    if (statStudent) statStudent.textContent = studentCount;
    if (statFaculty) statFaculty.textContent = facultyCount;
    if (statAdmin) statAdmin.textContent = adminCount;

    // --- RENDER CHARTS ---
    const ctx = document.getElementById('userDistributionChart');
    if (ctx) {
        // Destroy existing if needed to prevent reuse error
        if (window.userChart instanceof Chart) window.userChart.destroy();

        window.userChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Students', 'Faculty', 'Admins'],
                datasets: [{
                    data: [studentCount, facultyCount, adminCount],
                    backgroundColor: ['#6366f1', '#a855f7', '#ec4899'],
                    borderWidth: 0
                }]
            },
            options: { cutout: '70%', responsive: true }
        });
    }
}

function renderInstituteStats() {
    // Requires users AND institutions to be fetched.
    // Safe to check if arrays exist.
    if (!allInstitutions) return;

    // total institutes
    const instCount = allInstitutions.length;
    const elInst = document.getElementById('stat-inst-count');
    if (elInst) elInst.textContent = instCount;

    // We also show student/faculty counts here.
    if (allUsersList) {
        const studentCount = allUsersList.filter(u => u.role === 'Student').length;
        const facultyCount = allUsersList.filter(u => u.role === 'Faculty').length;

        const elStudent = document.getElementById('stat-inst-student-count');
        const elFaculty = document.getElementById('stat-inst-faculty-count');

        if (elStudent) elStudent.textContent = studentCount;
        if (elFaculty) elFaculty.textContent = facultyCount;
    }
}

// --- UI LOGIC ---

function isPostVisibleToUser(post, user) {
    if (!user) return false;
    if (user.role === 'Student' && post.audience === 'faculty_only') return false;
    if (user.role === 'Faculty' && post.audience === 'students_only') return false;
    return true;
}

function updateAvatar() {
    userAvatarContainer.innerHTML = '';
    if (currentUserProfile && currentUserProfile.photoUrl) {
        const img = document.createElement('img');
        img.src = currentUserProfile.photoUrl; // API should return full URL or handle static
        img.alt = currentUserProfile.name;
        img.className = 'h-10 w-10 rounded-full object-cover';
        img.onerror = () => {
            userAvatarContainer.innerHTML = `<div class="bg-slate-200 h-10 w-10 rounded-full flex items-center justify-center font-bold text-slate-500">${currentUserProfile.name.charAt(0)}</div>`;
        };
        userAvatarContainer.appendChild(img);
    } else if (currentUserProfile) {
        userAvatarContainer.innerHTML = `<div class="bg-slate-200 h-10 w-10 rounded-full flex items-center justify-center font-bold text-slate-500">${currentUserProfile.name.charAt(0)}</div>`;
    }
}

function createPostCardHTML(post) {
    const authorName = (post.authorId && post.authorId.name) ? post.authorId.name : 'Unknown User';
    const authorRole = (post.authorId && post.authorId.role) ? post.authorId.role : 'Member';
    const authorPhotoUrl = (post.authorId && post.authorId.photoUrl) ? post.authorId.photoUrl : null;

    const dateStr = new Date(post.date || post.createdAt).toLocaleDateString();

    let actionButtonsHTML = '<div class="flex space-x-2">';

    // Add to Calendar Button (for Events)
    if (post.category === 'event' && post.eventDate) {
        const d = new Date(post.eventDate);
        // Format YYYYMMDD
        const dateStr = d.toISOString().replace(/-|:|\.\d\d\d/g, "").slice(0, 8);
        // Link
        const calUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(post.title)}&dates=${dateStr}/${dateStr}&details=${encodeURIComponent(post.content.substring(0, 100))}`;

        actionButtonsHTML += `<a href="${calUrl}" target="_blank" class="mr-2 text-indigo-600 hover:text-indigo-800 text-xs font-semibold flex items-center" title="Add to Google Calendar">
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Save Date
        </a>`;
    }

    const authorId = post.authorId?._id || post.authorId?.id || post.authorId;

    // Permissions: Edit if Author or Admin
    if (currentUserProfile.id === authorId || currentUserProfile.role === 'Administrator') {
        actionButtonsHTML += `<button class="text-indigo-600 hover:text-indigo-800 text-xs font-semibold" onclick="handleEdit('${post._id || post.id}')">Edit</button>`;
    }

    // Pin & Archive (Admin & Faculty)
    if (currentUserProfile.role === 'Administrator' || currentUserProfile.role === 'Faculty') {
        actionButtonsHTML += `<button class="text-slate-500 hover:text-slate-800 text-xs" onclick="handlePin('${post._id || post.id}')">${post.pinned ? 'Unpin' : 'Pin'}</button>`;
        actionButtonsHTML += `<button class="text-slate-500 hover:text-slate-800 text-xs" onclick="handleArchive('${post._id || post.id}')">${post.archived ? 'Unarchive' : 'Archive'}</button>`;
    }

    // Delete (Admin or Author)
    if (currentUserProfile.role === 'Administrator' || currentUserProfile.id === authorId) {
        actionButtonsHTML += `<button class="text-red-500 hover:text-red-700 text-xs" onclick="handleDelete('${post.id}')">Delete</button>`;
    }

    actionButtonsHTML += '</div>';
    // Fallback: Check extension if mediaType is wrong (fixes old uploads)
    const isVideo = post.mediaType === 'video' || (post.mediaUrl && /\.(mp4|webm|ogg)$/i.test(post.mediaUrl));

    const mediaHTML = post.mediaUrl ?
        (!isVideo ?
            `<div class="relative group cursor-zoom-in" ondblclick="openMediaModal('${API_URL.replace('/api', '')}${post.mediaUrl}', 'image')">
                <img src="${API_URL.replace('/api', '')}${post.mediaUrl}" 
                class="w-full max-h-96 object-contain rounded-lg mb-4 bg-black/5 transition-transform">
            </div>` :
            `<div class="relative">
                <video src="${API_URL.replace('/api', '')}${post.mediaUrl}" 
                class="w-full max-h-96 object-contain rounded-lg mb-4 bg-black/5" controls autoplay muted loop playsinline></video>
            </div>`)
        : '';

    // Category Color Logic
    const categoryColors = {
        'announcement': 'bg-blue-100 text-blue-800 border-blue-200',
        'policy': 'bg-red-100 text-red-800 border-red-200',
        'circular': 'bg-amber-100 text-amber-800 border-amber-200',
        'achievement': 'bg-green-100 text-green-800 border-green-200',
        'event': 'bg-purple-100 text-purple-800 border-purple-200'
    };

    const catKey = (post.category || '').toLowerCase();
    const catClass = categoryColors[catKey] || 'bg-slate-100 text-slate-800 border-slate-200';
    // Border accent for card
    const borderClass = catClass.split(' ').find(c => c.startsWith('border-'))?.replace('border', 'border-l-4') || 'border-l-4 border-slate-200';

    // Check if liked by current user
    const currentUserId = currentUserProfile.id || currentUserProfile._id;
    const hasLiked = post.likes && post.likes.some(id => (id._id || id) === currentUserId);

    return `
        <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4 ${borderClass}" data-post-id="${post.id}">
            <div class="flex justify-between mb-4">
               <div class="flex items-center space-x-3">
                   ${authorPhotoUrl ?
            `<img src="${authorPhotoUrl}" class="h-10 w-10 rounded-full object-cover">` :
            `<div class="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-500">${authorName.charAt(0)}</div>`
        }
                   <div>
                       <h3 class="font-bold text-slate-900">${authorName}</h3>
                        <p class="text-xs text-slate-500">${authorRole} � ${dateStr}</p>
                       <span class="inline-block mt-1 px-2 py-0.5 text-xs font-semibold rounded ${catClass}">
                           ${post.category.toUpperCase()}
                       </span>
                       <span class="text-xs text-slate-500 ml-2">� ${post.institution}</span>
                   </div>
               </div>
               ${actionButtonsHTML}
            </div>
            <h4 class="font-bold text-lg mb-2">${post.title}</h4>
            ${mediaHTML}
            <div class="text-slate-700 mb-4 markdown-body">${converter.makeHtml(post.content)}</div>
            <div class="flex items-center space-x-4 border-t pt-4">
                <button onclick="handleLike('${post.id}', this)" 
                    class="flex items-center space-x-1 transition-colors ${hasLiked ? 'text-pink-600' : 'text-slate-500 hover:text-pink-500'}">
                    <svg id="like-icon-${post.id}" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" 
                        style="transition: transform 0.2s ease-out"
                        fill="${hasLiked ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    <span id="like-count-${post.id}">${post.likes ? post.likes.length : 0}</span>
                </button>
                <button onclick="toggleComments('${post.id}')" class="flex items-center space-x-1 text-slate-500 hover:text-indigo-600">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg> <span>${post.comments ? post.comments.length : 0}</span>
                </button>
            </div>
                ${post.archived ? `<div class="mt-3 text-xs text-red-600 font-semibold">Archived</div>` : ''}
            <div id="comments-${post.id}" class="hidden mt-4">
                 ${(post.comments || []).map(c => `<div class="bg-slate-50 p-2 rounded mb-2 text-sm"><span class="font-bold">User:</span> ${c.text}</div>`).join('')}
                 ${!(post.audience === 'students_only' && currentUserProfile.role === 'Student') ?
            `<form onsubmit="handleCommentSubmit(event, '${post.id}')" class="mt-2 flex">
                     <input type="text" class="flex-1 border rounded px-2 py-1 text-sm" placeholder="Add comment...">
                     <button type="submit" class="bg-indigo-600 text-white px-3 py-1 rounded text-sm ml-2">Post</button>
                  </form>` : '<p class="text-xs text-slate-400 italic mt-2 text-center">Comments disabled for students</p>'}
            </div>
        </div>
    `;
}

function getSkeletonLoaderHTML() {
    return `
        < div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4 animate-pulse" >
            <div class="flex space-x-3 mb-4">
                <div class="h-10 w-10 bg-slate-200 rounded-full"></div>
                <div class="flex-1 space-y-2 py-1">
                    <div class="h-4 bg-slate-200 rounded w-1/4"></div>
                    <div class="h-3 bg-slate-200 rounded w-1/3"></div>
                </div>
            </div>
            <div class="h-6 bg-slate-200 rounded w-3/4 mb-4"></div>
            <div class="h-48 bg-slate-200 rounded-lg mb-4"></div>
            <div class="space-y-2">
                <div class="h-4 bg-slate-200 rounded"></div>
                <div class="h-4 bg-slate-200 rounded w-5/6"></div>
            </div>
        </div >
        `.repeat(3); // Show 3 skeleton cards
}

function renderPosts(posts) {
    postsFeed.innerHTML = '';
    // Skeleton handled by fetchPosts before this is called


    if (posts.length === 0) {
        noPostsMessage.classList.remove('hidden');
        return;
    }
    noPostsMessage.classList.add('hidden');

    posts.forEach(post => {
        postsFeed.insertAdjacentHTML('beforeend', createPostCardHTML(post));
    });
}

function filterAndRender() {
    const searchTerm = searchInput.value.toLowerCase();
    let postsArray = Object.values(allPosts);

    let filtered = postsArray.filter(post => {
        if (!isPostVisibleToUser(post, currentUserProfile)) return false;

        const catMatch = currentCategoryFilter === 'all' || post.category === currentCategoryFilter;
        let instMatch = currentInstitutionFilter === 'all' || post.institution === currentInstitutionFilter;
        // User requested: "when i click on my post than it show my all post not categarize on institute"
        if (currentViewFilter === 'my-posts') instMatch = true;

        const searchMatch = post.title.toLowerCase().includes(searchTerm) || post.content.toLowerCase().includes(searchTerm);

        // View Filter (my-posts / archived / active)
        let viewMatch = true;
        if (typeof currentViewFilter !== 'undefined') {
            if (currentViewFilter === 'my-posts') {
                // authorId is populated, so it is an object. usage of optional chain for safety.
                const authorId = post.authorId?._id || post.authorId?.id || post.authorId;
                const myId = currentUserProfile?.id || currentUserProfile?._id;
                // Use loose equality to matches string vs objectId string
                viewMatch = authorId == myId;
            } else if (currentViewFilter === 'archived') {
                viewMatch = !!post.archived;
            } else if (currentViewFilter === 'active') {
                viewMatch = !post.archived;
            }
        }

        return catMatch && instMatch && searchMatch && viewMatch;
    });



    // Sort
    const sortOrder = document.getElementById('sort-posts-date')?.value || 'newest';
    filtered.sort((a, b) => {
        // Pinned posts always at top
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;

        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

    renderPosts(filtered);
}

// --- ACTIONS ---

async function handleLike(postId, btnElement) {
    // Prevent double-clicks
    if (btnElement.disabled) return;
    btnElement.disabled = true;

    // 1. Optimistic UI update
    const likeCountSpan = document.getElementById(`like-count-${postId}`);
    const likeIcon = document.getElementById(`like-icon-${postId}`);
    let currentCount = parseInt(likeCountSpan.innerText);

    // Toggle state class
    const isLiked = btnElement.classList.contains('text-pink-600');

    if (isLiked) {
        // Unlike
        btnElement.classList.remove('text-pink-600');
        btnElement.classList.add('text-slate-500');
        likeIcon.setAttribute('fill', 'none');
        likeIcon.classList.remove('text-pink-500');
        likeCountSpan.innerText = Math.max(0, currentCount - 1);
    } else {
        // Like with animation
        btnElement.classList.remove('text-slate-500');
        btnElement.classList.add('text-pink-600');
        likeIcon.setAttribute('fill', 'currentColor');
        likeCountSpan.innerText = currentCount + 1;

        // Add bounce animation
        likeIcon.style.transform = 'scale(1.3)';
        setTimeout(() => {
            likeIcon.style.transform = 'scale(1)';
        }, 200);
    }

    try {
        const res = await fetch(`${API_URL}/posts/${postId}/like`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ userId: currentUserProfile.id })
        });

        if (!res.ok) {
            throw new Error('Failed to like');
        }

        // Update local data
        const updatedPost = await res.json();
        if (updatedPost && updatedPost._id) {
            updatedPost.id = updatedPost._id;
            allPosts[postId] = updatedPost;
        }

        // Re-enable button
        btnElement.disabled = false;

    } catch (e) {
        console.error(e);
        // Revert UI on error
        if (isLiked) {
            btnElement.classList.add('text-pink-600');
            btnElement.classList.remove('text-slate-500');
            likeIcon.setAttribute('fill', 'currentColor');
            likeCountSpan.innerText = currentCount;
        } else {
            btnElement.classList.add('text-slate-500');
            btnElement.classList.remove('text-pink-600');
            likeIcon.setAttribute('fill', 'none');
            likeCountSpan.innerText = currentCount;
        }
        btnElement.disabled = false;
        showToast('Failed to update like', 'error');
    }
}

async function handleCommentSubmit(e, postId) {
    e.preventDefault();
    e.stopPropagation(); // Prevent event bubbling

    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;

    // Find the post
    const post = allPosts[postId];
    if (!post) return;

    // Show loading state on button
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = '...';
    submitBtn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ userId: currentUserProfile.id, text })
        });

        if (!res.ok) throw new Error('Failed to post comment');

        // Update with server response
        const updatedPost = await res.json();
        if (updatedPost && updatedPost._id) {
            updatedPost.id = updatedPost._id;
            allPosts[postId] = updatedPost;

            // Update only the comments section for this post
            const commentsDiv = document.getElementById(`comments-${postId}`);
            if (commentsDiv && commentsDiv.classList.contains('hidden')) {
                // If comments are hidden, just update the count
                const commentCountSpan = document.querySelector(`[onclick="toggleComments('${postId}')"] span`);
                if (commentCountSpan) {
                    commentCountSpan.textContent = updatedPost.comments.length;
                }
            } else {
                // If comments are visible, update the entire comments section
                updateCommentsSection(postId, updatedPost.comments);
            }
        }

        // Clear input
        input.value = '';
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;

        showToast('Comment added!', 'success');

    } catch (err) {
        console.error('Comment error:', err);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        showToast('Failed to post comment', 'error');
    }
}

// Helper function to update comments section without full re-render
function updateCommentsSection(postId, comments) {
    const commentsDiv = document.getElementById(`comments-${postId}`);
    if (!commentsDiv) return;

    const post = allPosts[postId];
    const canComment = !(post.audience === 'students_only' && currentUserProfile.role === 'Student');

    // Build comments HTML
    let commentsHTML = comments.map(c =>
        `<div class="bg-slate-50 p-2 rounded mb-2 text-sm"><span class="font-bold">User:</span> ${c.text}</div>`
    ).join('');

    // Add comment form if allowed
    if (canComment) {
        commentsHTML += `
            <form onsubmit="handleCommentSubmit(event, '${postId}')" class="mt-2 flex">
                <input type="text" class="flex-1 border rounded px-2 py-1 text-sm" placeholder="Add comment...">
                <button type="submit" class="bg-indigo-600 text-white px-3 py-1 rounded text-sm ml-2">Post</button>
            </form>
        `;
    } else {
        commentsHTML += '<p class="text-xs text-slate-400 italic mt-2 text-center">Comments disabled for students</p>';
    }

    commentsDiv.innerHTML = commentsHTML;

    // Update comment count in button
    const commentCountSpan = document.querySelector(`[onclick="toggleComments('${postId}')"] span`);
    if (commentCountSpan) {
        commentCountSpan.textContent = comments.length;
    }
}

async function handleDelete(postId) {
    if (!confirm("Delete this post?")) return;

    // Optimistic update - remove from UI immediately
    const originalPost = allPosts[postId];
    delete allPosts[postId];
    filterAndRender();
    showToast('Post deleted', 'success');

    try {
        const res = await fetch(`${API_URL}/posts/${postId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (!res.ok) throw new Error('Failed to delete');
    } catch (e) {
        console.error('Delete error:', e);
        // Revert on error
        allPosts[postId] = originalPost;
        filterAndRender();
        showToast('Failed to delete post', 'error');
    }
}

function toggleComments(postId) {
    const el = document.getElementById(`comments-${postId}`);
    el.classList.toggle('hidden');
}

// --- NEW ACTIONS ---
function handleEdit(postId) {
    // Prefill post form and open modal for editing
    const post = allPosts[postId] || Object.values(allPosts).find(p => (p._id === postId || p.id === postId));
    if (!post) {
        alert('Post data not found. Refresh the page and try again.');
        return;
    }

    document.getElementById('post-id').value = postId;
    document.getElementById('post-title').value = post.title || '';
    document.getElementById('post-content').value = post.content || '';
    document.getElementById('post-category').value = post.category || 'announcement';
    document.getElementById('post-audience').value = post.audience || 'everyone';
    if (post.institution) document.getElementById('post-institution').value = post.institution;
    if (post.eventDate) document.getElementById('post-event-date').value = new Date(post.eventDate).toISOString().slice(0, 10);

    // Set min date
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    document.getElementById('post-event-date').min = `${yyyy}-${mm}-${dd}`;

    postFormModal.classList.remove('hidden');
}

async function handlePin(postId) {
    if (!allPosts[postId]) return;

    // Optimistic Update
    const originalState = allPosts[postId].pinned;
    allPosts[postId].pinned = !originalState;
    filterAndRender();

    try {
        const res = await fetch(`${API_URL}/posts/${postId}/pin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: JSON.stringify({})
        });

        if (!res.ok) throw new Error('Failed to pin');

        const updatedPost = await res.json();
        // Update with fresh data if available
        if (updatedPost && updatedPost._id) {
            updatedPost.id = updatedPost._id; // Ensure ID mapping
            allPosts[postId] = updatedPost;
            filterAndRender();
        }
    } catch (err) {
        console.error(err);
        alert('Error pinning post');
        // Revert
        allPosts[postId].pinned = originalState;
        filterAndRender();
    }
}

async function handleArchive(postId) {
    if (!allPosts[postId]) return;

    // Optimistic Update
    const originalState = allPosts[postId].archived;
    allPosts[postId].archived = !originalState;
    filterAndRender();

    try {
        const res = await fetch(`${API_URL}/posts/${postId}/archive`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: JSON.stringify({})
        });

        if (!res.ok) throw new Error('Failed to archive');

        const updatedPost = await res.json();
        if (updatedPost && updatedPost._id) {
            updatedPost.id = updatedPost._id;
            allPosts[postId] = updatedPost;
            filterAndRender();
        }
    } catch (err) {
        console.error(err);
        alert('Error archiving post');
        // Revert
        allPosts[postId].archived = originalState;
        filterAndRender();
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const formData = new FormData();
    const postId = document.getElementById('post-id').value;
    formData.append('title', document.getElementById('post-title').value);
    formData.append('content', document.getElementById('post-content').value);
    formData.append('category', document.getElementById('post-category').value);
    formData.append('institution', document.getElementById('post-institution').value);
    formData.append('audience', document.getElementById('post-audience').value);
    formData.append('authorId', currentUserProfile.id);

    const file = document.getElementById('post-media-upload').files[0];
    if (file) {
        formData.append('image', file);
    }

    // Event date
    const eventDate = document.getElementById('post-event-date').value;
    if (eventDate) formData.append('eventDate', eventDate);

    try {
        let res;
        if (postId) {
            // Update existing post
            res = await fetch(`${API_URL}/posts/${postId}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: formData
            });
        } else {
            res = await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: formData
            });
        }

        if (res.ok) {
            document.getElementById('post-id').value = '';
            postFormModal.classList.add('hidden');
            fetchPosts();
        } else {
            const data = await res.json();
            alert(data.message || "Failed to save post");
        }
    } catch (e) {
        console.error(e);
        alert("Error saving post");
    }
}

// --- SETUP ---

function setupUserSession(user) {
    currentUserProfile = user;
    // Fix _id to id mapping if needed
    if (user._id && !user.id) currentUserProfile.id = user._id;

    console.log("DEBUG: Setting up session for:", user.email);
    console.log("DEBUG: Role detected:", user.role);
    console.log("DEBUG: Is Administrator?", user.role === 'Administrator');


    authContainer.classList.add('hidden');
    mainView.classList.remove('hidden');

    document.getElementById('user-name').textContent = user.name;
    document.getElementById('user-role-display').textContent = user.role;
    updateAvatar();

    updateAvatar();

    // Set default institution filter for Student and Faculty
    if (['Student', 'Faculty'].includes(user.role) && user.institution) {
        currentInstitutionFilter = user.institution;
    } else {
        currentInstitutionFilter = 'all';
    }

    fetchPosts();
    fetchInstitutions();
    renderRecommendations(); // Fetch AI recommendations
    fetchNotifications(); // Fetch Notifications

    // Always show Feed and My Posts for logged in users
    const feedBtn = document.querySelector('[data-view="active"]') || document.querySelector('[data-view="posts"]');
    if (feedBtn) feedBtn.classList.remove('hidden');

    // Explicitly select and show My Posts button
    // Explicitly select and show My Posts button only for Admin/Faculty
    const myPostsBtn = document.querySelector('[data-view="my-posts"]');
    if (myPostsBtn) {
        if (['Administrator', 'Faculty'].includes(user.role)) {
            myPostsBtn.classList.remove('hidden');
        } else {
            myPostsBtn.classList.add('hidden');
        }
    } else {
        console.error("DEBUG: My Posts button not found in DOM");
    }

    const role = (user.role || '').trim().toLowerCase();

    // Check against 'administrator' (lowercase)
    if (role === 'administrator') {
        addPostBtn.classList.remove('hidden');
        const userMgmtBtn = document.querySelector('[data-view="user-management"]');
        if (userMgmtBtn) userMgmtBtn.classList.remove('hidden');

        const instMgmtBtn = document.querySelector('[data-view="institute-management"]');
        if (instMgmtBtn) instMgmtBtn.classList.remove('hidden');
    } else if (role === 'faculty') {
        addPostBtn.classList.remove('hidden');
    } else {
        addPostBtn.classList.add('hidden');
    }
}

function handleViewSwitch(viewName) {
    // Handle Layout (Expand/Collapse)
    handleViewLayout(viewName);

    // Hide all main panels first
    postsContainer.classList.add('hidden');
    userManagementPanel.classList.add('hidden');
    instituteManagementPanel.classList.add('hidden');

    // Reset active states on sidebar buttons
    document.querySelectorAll('#library-filters button').forEach(btn => {
        btn.classList.remove('bg-indigo-50', 'text-indigo-700');
        btn.classList.add('text-slate-600', 'hover:bg-indigo-100', 'hover:text-indigo-800');
    });

    const activeBtn = document.querySelector(`[data-view="${viewName}"]`);
    if (activeBtn) {
        activeBtn.classList.remove('text-slate-600', 'hover:bg-indigo-100', 'hover:text-indigo-800');
        activeBtn.classList.add('bg-indigo-50', 'text-indigo-700');
    }

    if (viewName === 'user-management') {
        userManagementPanel.classList.remove('hidden');
        fetchUsers();
    } else if (viewName === 'institute-management') {
        instituteManagementPanel.classList.remove('hidden');
        // Fetch institutes if needed, though they are fetched at start.
        renderInstituteStats();
        renderInstitutesTable();
    } else {
        // Default: Posts
        postsContainer.classList.remove('hidden');
        currentViewFilter = viewName;
        // Logic to filter posts based on view (active/archived/my-posts) can be added to filterAndRender
        // For now, re-render posts
        filterAndRender();
    }
}

function handleViewLayout(viewName) {
    const rightSidebar = document.getElementById('right-sidebar');
    const mainContent = document.getElementById('main-content-area');
    const searchBar = document.getElementById('search-bar-container');

    if (viewName === 'user-management' || viewName === 'institute-management') {
        // Expand Mode: Hide sidebar & search, expand main content
        if (rightSidebar) rightSidebar.classList.add('hidden');
        if (searchBar) searchBar.classList.add('hidden');

        if (mainContent) {
            mainContent.classList.remove('col-span-6');
            mainContent.classList.add('col-span-9');
        }
    } else {
        // Normal Mode: Show sidebar & search, shrink main content
        if (rightSidebar) rightSidebar.classList.remove('hidden');
        if (searchBar) searchBar.classList.remove('hidden');

        if (mainContent) {
            mainContent.classList.remove('col-span-9');
            mainContent.classList.add('col-span-6');
        }
    }
}

function populateAllInstitutionDropdowns() {
    const selects = [
        document.getElementById('signup-institution'),
        document.getElementById('post-institution'),
        document.getElementById('new-faculty-institution')
    ];

    // Add to filter list
    if (filterInstitutionList) {
        // All Institutions Button
        const allActive = currentInstitutionFilter === 'all';
        const allClass = allActive
            ? "w-full text-left font-semibold py-3 px-4 rounded-xl mb-2 text-sm bg-slate-800 text-white shadow-md transition-all"
            : "w-full text-left font-medium py-3 px-4 rounded-xl mb-2 text-sm bg-slate-100 transition-all hover:bg-slate-200";

        filterInstitutionList.innerHTML = `<button onclick="setInstitutionFilter('all')" class="${allClass}">All Institutions</button>`;

        allInstitutions.forEach(inst => {
            const name = inst.name || inst;
            const isActive = currentInstitutionFilter === name;
            const btnClass = isActive
                ? "w-full text-left font-semibold py-3 px-4 rounded-xl mb-2 text-sm bg-slate-800 text-white shadow-md transition-all"
                : "w-full text-left font-medium py-2 px-4 rounded-xl mb-1 text-sm text-slate-500 hover:bg-slate-50 transition-all";

            filterInstitutionList.innerHTML += `<button onclick="setInstitutionFilter('${name}')" class="${btnClass}">${name}</button>`;

            selects.forEach(sel => {
                if (!sel) return;
                if (!Array.from(sel.options).some(opt => opt.value === name)) {
                    const opt = document.createElement('option');
                    opt.value = name;
                    opt.textContent = name;
                    sel.appendChild(opt);
                }
            });
        });
    }
}

function renderInstitutesTable() {
    // Note: Function name kept for compatibility, but now renders cards into 'institutes-grid'
    const grid = document.getElementById('institutes-grid');
    if (!grid) return;

    grid.innerHTML = allInstitutions.map(inst => {
        // Calculate Stats
        const studentCount = allUsersList ? allUsersList.filter(u => u.institution === inst.name && u.role === 'Student').length : 0;
        const facultyCount = allUsersList ? allUsersList.filter(u => u.institution === inst.name && u.role === 'Faculty').length : 0;
        const instId = inst._id || inst.id;

        return `
        <div class="bg-white rounded-3xl border border-slate-100 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group relative transform hover:-translate-y-1">
            <div class="p-6 cursor-pointer" onclick="toggleInstituteDetails('${instId}')">
                <div class="flex justify-between items-start mb-4">
                    <div class="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-indigo-200">
                        ${inst.name.charAt(0).toUpperCase()}
                    </div>
                    <button onclick="event.stopPropagation(); deleteInstitute('${instId}')" class="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-full transition-all opacity-0 group-hover:opacity-100 transform scale-90 group-hover:scale-100" title="Delete Institute">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
                
                <h3 class="font-bold text-xl text-slate-900 mb-1 leading-tight">${inst.name}</h3>
                <p class="text-sm text-slate-500 font-medium flex items-center">
                    <span class="w-2 h-2 rounded-full bg-green-500 mr-2"></span> Active Institute
                </p>
                
                <div id="inst-stats-${instId}" class="hidden mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4 animate-fade-in-down">
                    <div class="flex flex-col items-center bg-indigo-50 rounded-xl p-3 border border-indigo-100">
                        <span class="text-2xl font-bold text-indigo-700">${studentCount}</span>
                        <span class="text-xs font-semibold text-indigo-900 uppercase tracking-wide mt-1">Students</span>
                    </div>
                     <div class="flex flex-col items-center bg-purple-50 rounded-xl p-3 border border-purple-100">
                        <span class="text-2xl font-bold text-purple-700">${facultyCount}</span>
                        <span class="text-xs font-semibold text-purple-900 uppercase tracking-wide mt-1">Faculty</span>
                    </div>
                </div>
                
                <div class="mt-4 flex justify-end">
                    <span class="text-indigo-600 text-xs font-bold uppercase tracking-wider flex items-center group-hover:translate-x-1 transition-transform">
                        View Details <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
                    </span>
                </div>
            </div>
        </div>
        `;
    }).join('');
}

window.toggleInstituteDetails = function (id) {
    const statsEl = document.getElementById(`inst-stats-${id}`);
    if (statsEl) {
        if (statsEl.classList.contains('hidden')) {
            statsEl.classList.remove('hidden');
        } else {
            statsEl.classList.add('hidden');
        }
    }
};

window.deleteInstitute = async function (id) {
    if (!confirm('Delete this institute?')) return;
    try {
        const res = await fetch(`${API_URL}/institutions/${id}`, { method: 'DELETE' });
        if (res.ok) {
            fetchInstitutions();
        } else {
            const data = await res.json();
            alert(data.message || 'Failed to delete');
        }
    } catch (err) {
        console.error(err);
        alert('Error deleting institute');
    }
}

function setInstitutionFilter(inst) {
    currentInstitutionFilter = inst;

    // UI Feedback
    // Reset all
    filterInstitutionList.querySelectorAll('button').forEach(btn => {
        // Reset classes to default inactive state
        btn.className = "w-full text-left font-medium py-2 px-4 rounded-xl mb-1 text-sm text-slate-500 hover:bg-slate-50 transition-all";
    });

    // Set active
    // We need to find the button that corresponds to this institute. 
    // Since we generate buttons with onclick, finding by ID or text content is best.
    // The previous generation code didn't set IDs reliably.
    // Let's iterate and match textContent.
    Array.from(filterInstitutionList.querySelectorAll('button')).forEach(btn => {
        if (inst === 'all' && btn.textContent === 'All Institutions') {
            btn.className = "w-full text-left font-semibold py-3 px-4 rounded-xl mb-2 text-sm bg-slate-800 text-white shadow-md transition-all";
        } else if (btn.textContent === inst) {
            btn.className = "w-full text-left font-semibold py-3 px-4 rounded-xl mb-2 text-sm bg-slate-800 text-white shadow-md transition-all";
        }
    });

    filterAndRender();
    renderUpcomingEvents();
}

function setCategoryFilter(category) {
    currentCategoryFilter = category;

    // Update UI
    const container = document.getElementById('filter-category-list');
    if (!container) return;
    const buttons = container.querySelectorAll('button');

    buttons.forEach(btn => {
        const btnCat = btn.getAttribute('onclick').match(/'([^']+)'/)[1];

        // Base classes for all buttons
        let classes = "px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 border shadow-sm transform hover:-translate-y-0.5 ";

        if (btnCat === category) {
            // Active State
            if (category === 'all') classes += "bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-slate-200";
            else if (category === 'event') classes += "bg-purple-600 text-white border-purple-600 shadow-md ring-2 ring-purple-200";
            else if (category === 'announcement') classes += "bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-200";
            else if (category === 'circular') classes += "bg-amber-500 text-white border-amber-500 shadow-md ring-2 ring-amber-200";
            else if (category === 'policy') classes += "bg-red-600 text-white border-red-600 shadow-md ring-2 ring-red-200";
            else if (category === 'achievement') classes += "bg-green-600 text-white border-green-600 shadow-md ring-2 ring-green-200";
        } else {
            // Inactive State
            classes += "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:shadow-md";
        }

        btn.className = classes;
    });

    filterAndRender();
}

function renderFilters() {
    const container = document.getElementById('filter-category-list');
    if (!container) return;

    // Define Categories to show
    const categories = [
        { id: 'all', label: 'All Posts' },
        { id: 'announcement', label: 'Announcements' },
        { id: 'event', label: 'Events' },
        { id: 'circular', label: 'Circulars' },
        { id: 'policy', label: 'Policies' },
        { id: 'achievement', label: 'Achievements' }
    ];

    container.innerHTML = categories.map(cat =>
        `<button onclick="setCategoryFilter('${cat.id}')" class="px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 border border-slate-200 bg-white text-slate-600 shadow-sm hover:translate-y-0.5 hover:shadow-md">${cat.label}</button>`
    ).join('');

    // Initialize with current filter (usually 'all')
    setCategoryFilter(currentCategoryFilter);
}

function setupUserManagementTabs() {
    const container = document.getElementById('user-management-tabs');
    if (!container) return;

    const tabs = ['All', 'Student', 'Faculty', 'Administrator'];
    const tabLabels = {
        'All': 'All Users',
        'Student': 'Students',
        'Faculty': 'Faculty',
        'Administrator': 'Administrators'
    };

    container.innerHTML = tabs.map(tab => {
        const isActive = (currentUserFilter === tab.toLowerCase()) || (currentUserFilter === 'all' && tab === 'All');
        const activeClass = isActive
            ? 'border-indigo-500 text-indigo-600'
            : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300';

        return `
            <a href="#" onclick="setUserFilter('${tab === 'All' ? 'all' : tab}')"
               class="${activeClass} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors">
               ${tabLabels[tab]}
            </a>
         `;
    }).join('');
}

function setUserFilter(filter) {
    currentUserFilter = filter;
    setupUserManagementTabs(); // Re-render to update active state
    renderUserTable();
}

// Ensure global scope
window.setUserFilter = setUserFilter;
window.setCategoryFilter = setCategoryFilter;

function renderUserTable() {
    const tbody = document.getElementById('users-table-body');
    const search = document.getElementById('user-search-input').value.toLowerCase();

    if (!tbody) return;

    const filtered = allUsersList.filter(user => {
        // Role Filter
        if (currentUserFilter !== 'all' && user.role !== currentUserFilter) return false;

        // Search Filter
        const name = user.name.toLowerCase();
        const email = user.email.toLowerCase();
        return name.includes(search) || email.includes(search);
    });

    tbody.innerHTML = filtered.map(user => `
        <tr>
            <td class="px-4 py-4 whitespace-nowrap">
                <div class="flex items-center">
                    <div class="flex-shrink-0 h-10 w-10">
                        ${user.photoUrl
            ? `<img class="h-10 w-10 rounded-full object-cover" src="${user.photoUrl}" alt="">`
            : `<div class="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold">${user.name.charAt(0)}</div>`}
                    </div>
                    <div class="ml-4 max-w-[150px] sm:max-w-xs">
                        <div class="text-sm font-medium text-slate-900 truncate" title="${user.name}">${user.name}</div>
                        <div class="text-sm text-slate-500 truncate" title="${user.email}">${user.email}</div>
                    </div>
                </div>
            </td>
            <td class="px-4 py-4 whitespace-nowrap">
                <div class="text-sm text-slate-900 max-w-[150px] sm:max-w-[200px] truncate" title="${user.institution}">${user.institution}</div>
            </td>
            <td class="px-4 py-4 whitespace-nowrap">
                <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === 'Administrator' ? 'bg-purple-100 text-purple-800' : (user.role === 'Faculty' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800')}">
                    ${user.role}
                </span>
            </td>
            <td class="px-4 py-4 whitespace-nowrap text-left text-sm font-medium space-x-2">
                <a href="#" class="text-indigo-600 hover:text-indigo-900" onclick="alert('Edit feature coming soon')">Edit</a>
                <button onclick="handleDeleteUser('${user._id}')" class="text-red-600 hover:text-red-900">Delete</button>
            </td>
        </tr>
    `).join('');
}

function renderUpcomingEvents() {
    // 1. Filter for events with future dates
    // Use local YYYY-MM-DD comparison to fix timezone issues
    const today = new Date();
    const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');

    const events = Object.values(allPosts).filter(p => {
        if (p.category !== 'event' || !p.eventDate) return false;

        // Handle ISO string from backend if necessary (take YYYY-MM-DD part)
        const pDateStr = p.eventDate.toString().split('T')[0];

        // Check Institute Filter
        const instMatch = currentInstitutionFilter === 'all' || p.institution === currentInstitutionFilter;
        if (!instMatch) return false;

        // Compare string dates: "2025-12-25" > "2025-12-25" (Strictly Future)
        return pDateStr > todayStr;
    });

    // 2. Sort by nearest date first
    events.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

    // 3. Take all upcoming events (removed limit to allow scrolling)
    const upcoming = events;

    if (upcoming.length === 0) {
        eventsGrid.innerHTML = `
            <div class="flex flex-col items-center justify-center py-8 text-center animate-fade-in-down">
                <div class="h-16 w-16 bg-indigo-50 rounded-full flex items-center justify-center mb-3 shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                </div>
                <h3 class="text-slate-800 font-bold text-sm mb-1">No Upcoming Events</h3>
                <p class="text-slate-500 text-xs max-w-[200px] leading-relaxed">Stay tuned! We'll notify you when new events are scheduled.</p>
            </div>
        `;
        return;
    }

    eventsGrid.innerHTML = '';
    upcoming.forEach(e => {
        // Safe parsing: Handle ISO string or YYYY-MM-DD
        // This prevents "Invalid Date" errors when appending time to an ISO string
        const datePart = e.eventDate.toString().split('T')[0];
        const d = new Date(datePart + 'T00:00:00');

        const day = d.getDate();
        const month = d.toLocaleDateString(undefined, { month: 'short' });

        eventsGrid.insertAdjacentHTML('beforeend', `
            <div class="flex items-center space-x-3 mb-3 p-2 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer group" onclick="document.querySelector('[data-post-id=\\'${e.id}\\']').scrollIntoView({behavior: 'smooth'})">
                <div class="flex-shrink-0 w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex flex-col items-center justify-center border border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <span class="text-xs font-bold uppercase">${month}</span>
                    <span class="text-lg font-bold leading-none">${day}</span>
                </div>
                <div class="flex-1 min-w-0">
                    <h5 class="text-sm font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">${e.title}</h5>
                    <p class="text-xs text-slate-500 truncate">${e.institution}</p>
                </div>
            </div>
        `);
    });
}


async function renderRecommendations() {
    // AI Recommendations
    try {
        const res = await fetch(`${API_URL}/posts/recommendations`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        if (res.ok) {
            const recommendations = await res.json();
            if (recommendations.length === 0) {
                recommendationsGrid.innerHTML = '<p class="text-xs text-slate-500">No matching recommendations found.</p>';
                return;
            }

            recommendationsGrid.innerHTML = '';
            recommendations.forEach(post => {
                recommendationsGrid.insertAdjacentHTML('beforeend', `
                    <div class="p-3 bg-white border border-slate-100 rounded-lg mb-2 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onclick="document.querySelector('[data-post-id=\\'${post.id || post._id}\\']').scrollIntoView({behavior: 'smooth'})">
                        <div class="text-xs font-bold text-indigo-600 mb-1 uppercase tracking-wide">${post.category}</div>
                        <div class="text-sm font-semibold text-slate-800 line-clamp-2">${post.title}</div>
                        <div class="text-xs text-slate-400 mt-2 flex justify-between items-center">
                            <span>${new Date(post.date || post.createdAt).toLocaleDateString()}</span>
                            <span>? Match</span>
                        </div>
                    </div>
                `);
            });

        } else {
            recommendationsGrid.innerHTML = '<p class="text-xs text-slate-500">Could not load recommendations.</p>';
        }
    } catch (e) {
        console.error(e);
        recommendationsGrid.innerHTML = '<p class="text-xs text-slate-500">Error loading recommendations.</p>';
    }
}

// --- NOTIFICATIONS ---

async function fetchNotifications() {
    if (!currentUserProfile) return;
    try {
        const res = await fetch(`${API_URL}/notifications?userId=${currentUserProfile.id}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.ok) {
            userNotifications = await res.json();
            updateNotificationUI();
        }
    } catch (e) {
        console.error("Error fetching notifications:", e);
    }
}

function updateNotificationUI() {
    const unreadCount = userNotifications.filter(n => !n.read).length;
    notificationBadge.textContent = unreadCount;
    if (unreadCount > 0) {
        notificationBadge.classList.remove('hidden');
    } else {
        notificationBadge.classList.add('hidden');
    }

    // Header
    let html = `
        <div class="flex justify-between items-center px-4 py-3 border-b border-slate-100 bg-white sticky top-0 z-10">
            <h3 class="font-bold text-slate-800 text-sm">Notifications</h3>
            ${unreadCount > 0 ? `<button onclick="markAllNotificationsRead()" class="text-xs text-indigo-600 hover:text-indigo-800 font-medium">Mark all read</button>` : ''}
        </div>
    `;

    // Scrollable Content
    html += '<div class="max-h-80 overflow-y-auto custom-scrollbar">';

    if (userNotifications.length === 0) {
        html += '<div class="p-4 text-center text-sm text-slate-500">No notifications</div>';
    } else {
        userNotifications.forEach(n => {
            const bgClass = n.read ? 'bg-white' : 'bg-blue-50';
            html += `
                <div onclick="markNotificationRead('${n._id || n.id}')" class="p-3 border-b border-slate-100 ${bgClass} hover:bg-slate-50 cursor-pointer transition-colors block">
                    <p class="text-sm text-slate-800 ${n.read ? '' : 'font-semibold'}">${n.message}</p>
                    <p class="text-xs text-slate-500 mt-1">${new Date(n.createdAt).toLocaleDateString()}</p>
                </div>
            `;
        });
    }

    html += '</div>'; // Close scrollable container

    // Add "View All" footer if needed, or just leave it
    // html += '<div class="p-2 text-center border-t border-slate-100"><a href="#" class="text-xs text-indigo-600 font-semibold">View All</a></div>';

    notificationsPanel.innerHTML = html;
}

window.markAllNotificationsRead = async function () {
    // Optimistic UI
    const unread = userNotifications.filter(n => !n.read);
    unread.forEach(n => n.read = true);
    updateNotificationUI();

    // API Calls (Batch would be better, but loop for now)
    for (const n of unread) {
        try {
            await fetch(`${API_URL}/notifications/${n._id || n.id}/read`, { method: 'PUT' });
        } catch (e) { console.error(e); }
    }
}

window.markNotificationRead = async function (id) {
    try {
        await fetch(`${API_URL}/notifications/${id}/read`, { method: 'PUT' });

        // Remove from local state so it disappears from the list
        userNotifications = userNotifications.filter(n => (n._id !== id && n.id !== id));

        updateNotificationUI();
    } catch (e) { console.error(e); }
};

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    fetchInstitutions();

    loginForm.addEventListener('submit', handleLogin);
    signupForm.addEventListener('submit', handleSignup);
    logoutButton.addEventListener('click', handleLogout);

    showSignupBtn.addEventListener('click', () => {
        loginView.classList.add('hidden');
        signupView.classList.remove('hidden');
    });

    showLoginBtn.addEventListener('click', () => {
        signupView.classList.add('hidden');
        loginView.classList.remove('hidden');
    });

    // Show Notifications on Hover
    if (notificationBellContainer) {
        notificationBellContainer.addEventListener('mouseenter', () => {
            notificationsPanel.classList.remove('hidden');
        });

        notificationBellContainer.addEventListener('mouseleave', (e) => {
            // Check if mouse is moving to the notifications panel
            const toElement = e.relatedTarget;
            if (toElement && notificationsPanel.contains(toElement)) {
                return; // Don't hide if moving to panel
            }

            // Hide with slight delay to allow moving to panel
            setTimeout(() => {
                if (!notificationsPanel.matches(':hover') && !notificationBellContainer.matches(':hover')) {
                    notificationsPanel.classList.add('hidden');
                }
            }, 100);
        });

        // Also hide when mouse leaves the panel
        notificationsPanel.addEventListener('mouseleave', (e) => {
            const toElement = e.relatedTarget;
            if (toElement && notificationBellContainer.contains(toElement)) {
                return; // Don't hide if moving back to bell
            }

            notificationsPanel.classList.add('hidden');
        });
    }

    addPostBtn.addEventListener('click', () => {
        document.getElementById('post-form').reset();
        postFormModal.classList.remove('hidden');
        document.getElementById('event-date-wrapper').classList.add('hidden'); // Reset visibility
        document.getElementById('post-media-preview').innerHTML = ''; // Clear preview

        // Set min date to today
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        document.getElementById('post-event-date').min = `${yyyy}-${mm}-${dd}`;
    });

    // Toggle Event Date Visibility
    const postCategorySelect = document.getElementById('post-category');
    if (postCategorySelect) {
        postCategorySelect.addEventListener('change', (e) => {
            const dateWrapper = document.getElementById('event-date-wrapper');
            if (e.target.value === 'event') {
                dateWrapper.classList.remove('hidden');
            } else {
                dateWrapper.classList.add('hidden');
            }
        });
    }

    if (closePostFormBtn) {
        closePostFormBtn.addEventListener('click', () => {
            postFormModal.classList.add('hidden');
        });
    }

    // --- Settings Modal ---
    if (userInfo) {
        userInfo.addEventListener('click', () => {
            settingsModal.classList.remove('hidden');
            // Pre-fill
            if (currentUserProfile) {
                document.getElementById('settings-name').value = currentUserProfile.name || '';
                document.getElementById('settings-designation').value = currentUserProfile.designation || '';
                document.getElementById('settings-department').value = currentUserProfile.department || '';
                document.getElementById('settings-bio').value = currentUserProfile.bio || '';
                document.getElementById('settings-email').value = currentUserProfile.email || '';

                // Handle Interests (Array -> Comma String)
                const interests = currentUserProfile.interests || [];
                document.getElementById('settings-interests').value = Array.isArray(interests) ? interests.join(', ') : interests;
            }
        });
    }

    if (closeSettingsModalBtn) {
        closeSettingsModalBtn.addEventListener('click', () => {
            settingsModal.classList.add('hidden');
        });
    }

    if (cancelSettingsBtn) {
        cancelSettingsBtn.addEventListener('click', () => {
            settingsModal.classList.add('hidden');
        });
    }

    if (settingsForm) {
        settingsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = settingsForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Saving...';

            try {
                const formData = new FormData();
                formData.append('name', document.getElementById('settings-name').value);
                formData.append('designation', document.getElementById('settings-designation').value);
                formData.append('department', document.getElementById('settings-department').value);
                formData.append('bio', document.getElementById('settings-bio').value);
                formData.append('interests', document.getElementById('settings-interests').value);

                const passwordVal = document.getElementById('settings-password').value;
                if (passwordVal && passwordVal.trim() !== '') {
                    formData.append('password', passwordVal);
                }

                const photoInput = document.getElementById('settings-photo-upload');
                if (photoInput && photoInput.files[0]) {
                    formData.append('photo', photoInput.files[0]);
                }

                const userId = currentUserProfile.id || currentUserProfile._id;
                const res = await fetch(`${API_URL}/auth/profile/${userId}`, {
                    method: 'PUT',
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                    body: formData
                });

                if (res.ok) {
                    const data = await res.json();
                    currentUserProfile = data.user; // Update local state
                    alert('Profile updated successfully!');
                    settingsModal.classList.add('hidden');
                    checkAuth(); // Refresh UI
                } else {
                    const data = await res.json();
                    alert(data.message || 'Failed to update profile');
                }
            } catch (err) {
                console.error(err);
                alert(`Error: ${err.message}`);
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });

        // Photo Preview Logic
        if (changePhotoBtn && settingsPhotoUpload) {
            changePhotoBtn.addEventListener('click', () => settingsPhotoUpload.click());
        }
        if (settingsPhotoUpload && settingsPhotoPreview) {
            settingsPhotoUpload.addEventListener('change', () => {
                const file = settingsPhotoUpload.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => settingsPhotoPreview.src = e.target.result;
                    reader.readAsDataURL(file);
                }
            });
        }
    }

    // --- Forgot Password Modal ---
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            forgotPasswordModal.classList.remove('hidden');
            resetStatus.classList.add('hidden');
            forgotPasswordForm.reset();
        });
    }

    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('reset-email').value;
            const btn = forgotPasswordForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;

            btn.disabled = true;
            btn.textContent = "Processing...";
            resetStatus.classList.add('hidden');

            try {
                const res = await fetch(`${API_URL}/auth/forgot-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                });

                const data = await res.json();

                if (res.ok) {
                    // Check if backend returned a reset link directly (email not configured)
                    if (data.showLink && data.resetLink) {
                        resetStatus.innerHTML = `
                            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
                                <p class="text-sm text-blue-800 font-semibold mb-2">✓ Reset link generated!</p>
                                <p class="text-xs text-blue-700 mb-2">Email not configured. Use this link to reset your password:</p>
                                <div class="bg-white border border-blue-300 rounded p-2 mb-2 text-xs break-all">
                                    <a href="${data.resetLink}" target="_blank" class="text-indigo-600 hover:text-indigo-800 underline">${data.resetLink}</a>
                                </div>
                                <p class="text-xs text-blue-600 italic">Link expires in 15 minutes</p>
                            </div>
                        `;
                        resetStatus.className = "block mt-2";
                    } else {
                        // Email was sent successfully
                        resetStatus.textContent = data.message;
                        resetStatus.className = "text-sm text-center text-green-600 block mt-2";
                        showToast('Password reset link sent to your email', 'success');
                        setTimeout(() => {
                            forgotPasswordModal.classList.add('hidden');
                        }, 3000);
                    }
                } else {
                    resetStatus.textContent = data.message;
                    resetStatus.className = "text-sm text-center text-red-500 block mt-2";
                    showToast(data.message, 'error');
                }
            } catch (err) {
                console.error(err);
                resetStatus.textContent = "Error sending request";
                resetStatus.className = "text-sm text-center text-red-500 block mt-2";
                showToast("Error connecting to server", 'error');
            } finally {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    }

    if (closeForgotPasswordBtn) {
        closeForgotPasswordBtn.addEventListener('click', () => {
            forgotPasswordModal.classList.add('hidden');
        });
    }

    const postForm = document.getElementById('post-form');
    if (postForm) {
        postForm.addEventListener('submit', handleFormSubmit);
    }

    // --- Add Faculty Form ---
    if (addFacultyForm) {
        addFacultyForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('new-faculty-email').value;
            const name = document.getElementById('new-faculty-name').value;
            const institution = document.getElementById('new-faculty-institution').value;
            const password = "password123";

            if (!email || !name || !institution) {
                alert("Please fill all fields");
                return;
            }

            try {
                const res = await fetch(`${API_URL}/auth/signup`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name,
                        email,
                        password,
                        institution,
                        role: 'Faculty',
                        interests: []
                    })
                });

                const data = await res.json();
                if (res.ok) {
                    facultyCreationStatus.textContent = `Faculty ${name} created successfully!`;
                    facultyCreationStatus.className = "mt-2 text-sm text-green-600 block";
                    addFacultyForm.reset();
                    fetchUsers();
                } else {
                    facultyCreationStatus.textContent = data.message || "Failed to create faculty";
                    facultyCreationStatus.className = "mt-2 text-sm text-red-500 block";
                }
            } catch (err) {
                console.error(err);
                facultyCreationStatus.textContent = "Error connecting to server";
                facultyCreationStatus.className = "mt-2 text-sm text-red-500 block";
            }
        });
    }

    // --- Add Institute Form ---
    if (addInstituteForm) {
        addInstituteForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = newInstituteNameInput.value.trim();
            if (!name) {
                alert('Please enter institute name');
                return;
            }

            try {
                const res = await fetch(`${API_URL}/institutions`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                    body: JSON.stringify({ name })
                });

                const data = await res.json();
                if (res.ok) {
                    newInstituteNameInput.value = '';
                    fetchInstitutions();
                } else {
                    alert(data.message || 'Failed to add institute');
                }
            } catch (err) {
                console.error(err);
                alert('Error connecting to server');
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', filterAndRender);
    }

    // Sidebar View Switching
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const view = e.target.getAttribute('data-view');
            handleViewSwitch(view);
        });
    });

    function clearAllFilters() {
        if (searchInput) searchInput.value = '';
        currentCategoryFilter = 'all';
        currentInstitutionFilter = 'all';
        filterAndRender();
    }

    // Global exposure for inline onclicks
    window.clearAllFilters = clearAllFilters;
    window.filterAndRender = filterAndRender;
    window.handleLike = handleLike;
    window.handleDelete = handleDelete;
    window.toggleComments = toggleComments;
    window.handleCommentSubmit = handleCommentSubmit;
    window.setInstitutionFilter = setInstitutionFilter;
    window.handleEdit = handleEdit;
    window.handlePin = handlePin;
    window.handleArchive = handleArchive;
    window.openMediaModal = openMediaModal; // Expose to window

    // --- Media Viewer Modal Logic ---
    const mediaModal = document.getElementById('media-viewer-modal');
    const mediaContent = document.getElementById('media-viewer-content');
    const closeMediaBtn = document.getElementById('close-media-viewer-btn');

    function openMediaModal(url, type) {
        if (!mediaModal) return;
        mediaContent.innerHTML = ''; // Clear previous

        if (type === 'video') {
            mediaContent.innerHTML = `<video src="${url}" controls autoplay class="max-w-full max-h-[85vh] rounded-lg shadow-2xl outline-none bg-black"></video>`;
        } else {
            mediaContent.innerHTML = `<img src="${url}" class="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl bg-black">`;
        }
        mediaModal.classList.remove('hidden');
    }

    if (closeMediaBtn) {
        closeMediaBtn.addEventListener('click', () => {
            mediaModal.classList.add('hidden');
            mediaContent.innerHTML = ''; // Stop video playback
        });
    }

    if (mediaModal) {
        mediaModal.addEventListener('click', (e) => {
            if (e.target === mediaModal) {
                mediaModal.classList.add('hidden');
                mediaContent.innerHTML = '';
            }
        });
    }

    // --- Dark Mode ---
    if (darkModeToggle) {
        // Init
        if (localStorage.getItem('theme') === 'dark') {
            document.documentElement.classList.add('dark');
        }

        darkModeToggle.addEventListener('click', () => {
            document.documentElement.classList.toggle('dark');
            if (document.documentElement.classList.contains('dark')) {
                localStorage.setItem('theme', 'dark');
            } else {
                localStorage.setItem('theme', 'light');
            }
        });
    }
    // End Dark Mode Logic

    // --- Export ---
    // No need for event listener here since we use inline onclick in HTML
}); // End of BOM content loaded

// Exposed global function for button click
window.downloadUsersExcel = function () {
    console.log("Download requested. Users:", allUsersList ? allUsersList.length : 0);

    if (!allUsersList || allUsersList.length === 0) {
        alert("No users data available to download. Please wait for the list to load.");
        return;
    }

    const headers = ["Name", "Email", "Role", "Institution", "Designation", "Department"];

    // Proper CSV escaping
    const rows = allUsersList.map(u => [
        u.name,
        u.email,
        u.role,
        u.institution || "",
        u.designation || "",
        u.department || ""
    ].map(field => {
        const str = (field || '').toString();
        // Escape quotes
        return `"${str.replace(/"/g, '""')}"`;
    }).join(","));

    const csvContent = [headers.join(","), ...rows].join("\n");

    // Blob is more reliable than data URI for larger files
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `users_list_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Cleanup
    setTimeout(() => URL.revokeObjectURL(url), 100);
};

window.handleDeleteUser = async function (userId) {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) return;

    try {
        const res = await fetch(`${API_URL}/auth/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await res.json();

        if (res.ok) {
            alert("User deleted successfully");
            fetchUsers(); // Refresh the list
        } else {
            alert(data.message || "Failed to delete user");
        }
    } catch (e) {
        console.error(e);
        alert("Error connecting to server");
    }
};
