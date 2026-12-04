/**
 * KODEX Studio Platform - Main JavaScript
 * Core utilities and global functions
 */

// =================================
// Global Configuration
// =================================
const CONFIG = {
    APP_NAME: 'KODEX Studio',
    VERSION: '1.0.0',
    API_BASE_URL: '/api/v1', // Update with actual backend URL
    AUTO_SAVE_INTERVAL: 30000, // 30 seconds
    SESSION_TIMEOUT: 3600000, // 1 hour
    ANIMATION_DURATION: 300
};

// =================================
// Utility Functions
// =================================

/**
 * Safely parse JSON with fallback
 */
function safeParse(jsonString, fallback = null) {
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.error('JSON parse error:', e);
        return fallback;
    }
}

/**
 * Format date to readable string
 */
function formatDate(date) {
    const d = new Date(date);
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return d.toLocaleDateString('en-US', options);
}

/**
 * Format time ago (e.g., "2 hours ago")
 */
function timeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + ' years ago';

    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + ' months ago';

    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + ' days ago';

    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + ' hours ago';

    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + ' minutes ago';

    return 'Just now';
}

/**
 * Debounce function to limit function calls
 */
function debounce(func, wait) {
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
 * Throttle function to limit function execution rate
 */
function throttle(func, limit) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Generate unique ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// =================================
// Storage Management
// =================================

const Storage = {
    /**
     * Set item in localStorage
     */
    set(key, value) {
        try {
            const data = JSON.stringify(value);
            localStorage.setItem(key, data);
            return true;
        } catch (e) {
            console.error('Storage set error:', e);
            return false;
        }
    },

    /**
     * Get item from localStorage
     */
    get(key, fallback = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch (e) {
            console.error('Storage get error:', e);
            return fallback;
        }
    },

    /**
     * Remove item from localStorage
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Storage remove error:', e);
            return false;
        }
    },

    /**
     * Clear all localStorage
     */
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (e) {
            console.error('Storage clear error:', e);
            return false;
        }
    }
};

// =================================
// Session Management
// =================================

const Session = {
    /**
     * Set session data
     */
    set(key, value) {
        try {
            sessionStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Session set error:', e);
            return false;
        }
    },

    /**
     * Get session data
     */
    get(key, fallback = null) {
        try {
            const data = sessionStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch (e) {
            console.error('Session get error:', e);
            return fallback;
        }
    },

    /**
     * Check if user is logged in
     */
    isLoggedIn() {
        return !!(Storage.get('smartcode_user') || Session.get('smartcode_user'));
    },

    /**
     * Get current user data
     */
    getCurrentUser() {
        return Storage.get('smartcode_user') || Session.get('smartcode_user');
    },

    /**
     * Logout user
     */
    logout() {
        Storage.remove('smartcode_user');
        Session.clear();
        window.location.href = './pages/login.html';
    }
};

// =================================
// Notification System
// =================================

const Notification = {
    /**
     * Show notification
     */
    show(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 1rem 1.5rem;
      background: ${this.getBackgroundColor(type)};
      color: white;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
      z-index: 10000;
      animation: slideInRight 0.3s ease-out;
      max-width: 400px;
    `;

        const icon = this.getIcon(type);
        notification.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <span style="font-size: 1.5rem;">${icon}</span>
        <span>${escapeHTML(message)}</span>
      </div>
    `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, duration);
    },

    getBackgroundColor(type) {
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };
        return colors[type] || colors.info;
    },

    getIcon(type) {
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        return icons[type] || icons.info;
    }
};

// Add notification animation styles
const style = document.createElement('style');
style.textContent = `
  @keyframes slideInRight {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

// =================================
// Modal System
// =================================

const Modal = {
    /**
     * Show modal
     */
    show(title, content) {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        modalOverlay.id = 'dynamicModal';

        modalOverlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHTML(title)}</h3>
          <button class="modal-close" onclick="Modal.close()">×</button>
        </div>
        <div class="modal-body">${content}</div>
      </div>
    `;

        document.body.appendChild(modalOverlay);
        setTimeout(() => modalOverlay.classList.add('active'), 10);

        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) this.close();
        });

        const escHandler = (e) => {
            if (e.key === 'Escape') {
                this.close();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
    },

    /**
     * Close modal
     */
    close() {
        const modal = document.getElementById('dynamicModal');
        if (modal) {
            modal.classList.remove('active');
            setTimeout(() => modal.remove(), 300);
        }
    }
};

// =================================
// Form Validation
// =================================

const Validator = {
    /**
     * Validate email
     */
    email(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    /**
     * Validate password strength
     */
    password(password) {
        const minLength = password.length >= 8;
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSpecial = /[^A-Za-z0-9]/.test(password);

        return {
            valid: minLength && hasUpper && hasLower && (hasNumber || hasSpecial),
            strength: [minLength, hasUpper && hasLower, hasNumber, hasSpecial].filter(Boolean).length
        };
    },

    /**
     * Validate username
     */
    username(username) {
        return /^[a-zA-Z0-9_]{3,20}$/.test(username);
    }
};

// =================================
// Code Editor Utilities
// =================================

const CodeEditor = {
    /**
     * Count lines in code
     */
    countLines(code) {
        return code.split('\n').length;
    },

    /**
     * Format code (basic)
     */
    format(code) {
        return code.split('\n').map(line => line.trim()).join('\n');
    },

    /**
     * Detect language from code
     */
    detectLanguage(code) {
        if (code.includes('def ') || code.includes('import ')) return 'python';
        if (code.includes('function ') || code.includes('const ') || code.includes('let ')) return 'javascript';
        if (code.includes('public class ')) return 'java';
        if (code.includes('#include') || code.includes('std::')) return 'cpp';
        return 'unknown';
    }
};

// =================================
// Initialize on DOM Ready
// =================================

document.addEventListener('DOMContentLoaded', () => {
    console.log(`${CONFIG.APP_NAME} v${CONFIG.VERSION} initialized`);

    // Add smooth scroll behavior
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Track session time
    Session.set('session_start', new Date().toISOString());
});

// =================================
// Export for use in other scripts
// =================================

window.KODEX = window.SmartCode = {
    CONFIG,
    Storage,
    Session,
    Notification,
    Modal,
    Validator,
    CodeEditor,
    safeParse,
    formatDate,
    timeAgo,
    debounce,
    throttle,
    escapeHTML,
    generateId
};
