/**
 * Toast Notification System — Beautiful animated notifications
 * Supports: success, error, warning, info, achievement
 * Auto-dismiss with progress bar, stacking support
 */
(function () {
    'use strict';

    var _container = null;
    var _counter = 0;

    var ICONS = {
        success:     '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
        error:       '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        warning:     '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info:        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        achievement: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>',
    };

    var COLORS = {
        success:     { bg: 'rgba(16,185,129,0.12)', border: '#10b981', bar: '#10b981' },
        error:       { bg: 'rgba(239,68,68,0.12)',  border: '#ef4444', bar: '#ef4444' },
        warning:     { bg: 'rgba(245,158,11,0.12)', border: '#f59e0b', bar: '#f59e0b' },
        info:        { bg: 'rgba(59,130,246,0.12)',  border: '#3b82f6', bar: '#3b82f6' },
        achievement: { bg: 'rgba(245,158,11,0.12)', border: '#f59e0b', bar: '#f59e0b' },
    };

    function _ensureContainer() {
        if (_container) return;
        _container = document.createElement('div');
        _container.id = 'toast-container';
        _container.style.cssText = 'position:fixed;top:24px;right:24px;z-index:99999;display:flex;flex-direction:column;gap:12px;pointer-events:none;max-width:420px;width:100%;';
        document.body.appendChild(_container);
    }

    function _injectStyles() {
        if (document.getElementById('toast-system-css')) return;
        var style = document.createElement('style');
        style.id = 'toast-system-css';
        style.textContent = [
            '@keyframes toastSlideIn { from { transform: translateX(120%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }',
            '@keyframes toastSlideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(120%); opacity: 0; } }',
            '@keyframes toastProgress { from { width: 100%; } to { width: 0%; } }',
            '@keyframes achieveGlow { 0%,100% { box-shadow: 0 0 8px rgba(245,158,11,0.3); } 50% { box-shadow: 0 0 24px rgba(245,158,11,0.6), 0 0 48px rgba(245,158,11,0.2); } }',
            '.toast-item { pointer-events:auto; display:flex; align-items:flex-start; gap:12px; padding:14px 18px 14px 16px; border-radius:14px; backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); border:1px solid; animation:toastSlideIn 0.4s cubic-bezier(0.16,1,0.3,1); position:relative; overflow:hidden; cursor:pointer; font-family:"Inter",system-ui,sans-serif; }',
            '.toast-item.removing { animation:toastSlideOut 0.35s cubic-bezier(0.16,1,0.3,1) forwards; }',
            '.toast-item.achievement { animation:toastSlideIn 0.4s cubic-bezier(0.16,1,0.3,1), achieveGlow 2s ease-in-out infinite; }',
            '.toast-icon { flex-shrink:0; margin-top:2px; }',
            '.toast-body { flex:1; min-width:0; }',
            '.toast-title { font-weight:700; font-size:0.9rem; color:#1e293b; margin-bottom:2px; }',
            '.toast-message { font-size:0.82rem; color:#64748b; line-height:1.4; }',
            '.toast-close { flex-shrink:0; background:none; border:none; cursor:pointer; color:#94a3b8; font-size:18px; line-height:1; padding:0 0 0 8px; transition:color 0.2s; }',
            '.toast-close:hover { color:#1e293b; }',
            '.toast-progress { position:absolute; bottom:0; left:0; height:3px; border-radius:0 0 14px 14px; animation:toastProgress linear forwards; }',
        ].join('\n');
        document.head.appendChild(style);
    }

    function show(type, title, message, duration) {
        _injectStyles();
        _ensureContainer();
        duration = duration || (type === 'achievement' ? 6000 : 4000);
        var colors = COLORS[type] || COLORS.info;
        var icon = ICONS[type] || ICONS.info;

        var id = 'toast-' + (++_counter);
        var el = document.createElement('div');
        el.className = 'toast-item' + (type === 'achievement' ? ' achievement' : '');
        el.id = id;
        el.style.background = colors.bg;
        el.style.borderColor = colors.border;

        el.innerHTML =
            '<div class="toast-icon">' + icon + '</div>' +
            '<div class="toast-body">' +
                '<div class="toast-title">' + _esc(title) + '</div>' +
                (message ? '<div class="toast-message">' + _esc(message) + '</div>' : '') +
            '</div>' +
            '<button class="toast-close" aria-label="Close">&times;</button>' +
            '<div class="toast-progress" style="background:' + colors.bar + ';animation-duration:' + duration + 'ms;"></div>';

        el.querySelector('.toast-close').addEventListener('click', function () { _dismiss(id); });
        el.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') _dismiss(id); });

        _container.appendChild(el);

        setTimeout(function () { _dismiss(id); }, duration);
        return id;
    }

    function _dismiss(id) {
        var el = document.getElementById(id);
        if (!el || el.classList.contains('removing')) return;
        el.classList.add('removing');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    }

    function _esc(s) {
        var d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
    }

    window.Toast = {
        success:     function (title, msg, dur) { return show('success', title, msg, dur); },
        error:       function (title, msg, dur) { return show('error', title, msg, dur); },
        warning:     function (title, msg, dur) { return show('warning', title, msg, dur); },
        info:        function (title, msg, dur) { return show('info', title, msg, dur); },
        achievement: function (title, msg, dur) { return show('achievement', title, msg, dur); },
        dismiss:     _dismiss,
    };
})();
