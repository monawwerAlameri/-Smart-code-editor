/* ─── Theme data (MUST be first — referenced immediately) ──────────────────── */
var ROLE_THEMES_DATA = {
    student: {
        sidebarBg:       'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
        sidebarBorder:   '#E2E8F0',
        accentColor:     '#1D4ED8',
        accentColorRgb:  '29,78,216',
        secondaryColor:  '#0EA5E9',
        avatarBg:        '#1D4ED8',
        avatarBorder:    '#38BDF8',
        logoBorder:      '#BFDBFE',
        logoShadow:      'rgba(29,78,216,0.18)',
        badgeBg:         'rgba(29,78,216,0.10)',
        badgeColor:      '#1D4ED8',
        badgeText:       'Student',
        bgSoft:          '#F5F7FB',
        borderLight:     '#E2E8F0',
        gradientPrimary: 'linear-gradient(90deg, #1E3A8A, #1D4ED8, #0EA5E9)',
        gradientWelcome: 'linear-gradient(125deg, #1E3A8A 0%, #1D4ED8 52%, #0284C7 100%)',
        gradientHero:    'linear-gradient(125deg, #1E3A8A 0%, #1D4ED8 52%, #0284C7 100%)',
        gradientActive:  'linear-gradient(95deg, rgba(29,78,216,0.12), rgba(14,165,233,0.06))',
        activeBorder:    '#1D4ED8',
        activeIcon:      '#1D4ED8',
        activeText:      '#1E3A8A',
        dividerGradient: 'linear-gradient(90deg, transparent, #CBD5E1, #93C5FD, transparent)',
        sidebarUserBg:   '#F8FAFC',
        sidebarUserBorder:'#E2E8F0',
        userInfoColor:   '#64748B',
        hoverBg:         'rgba(29,78,216,0.07)',
        iconColor:       '#64748B',
        searchBorder:    '#E2E8F0',
        searchShadow:    'rgba(15,23,42,0.04)',
        searchFocusShadow:'rgba(29,78,216,0.16)',
        shortcutBg:      '#EFF6FF',
        shortcutColor:   '#1D4ED8',
        cardBorderColor: '#E2E8F0',
        cardShadow:      'rgba(15,23,42,0.06)',
        cardHoverBorder: '#93C5FD',
        progressFill:    'linear-gradient(90deg, #1D4ED8, #0EA5E9)',
        quickItemBg:     '#F8FAFC',
        glowShadow:      '0 12px 28px rgba(29,78,216,0.18)',
        btnGlowColor:    '#1D4ED8',
        statCards: [
            'linear-gradient(135deg, #1E3A8A, #1D4ED8, #0EA5E9)',
            'linear-gradient(135deg, #0284C7, #0EA5E9, #38BDF8)',
            'linear-gradient(135deg, #059669, #10B981, #34D399)',
            'linear-gradient(135deg, #EA580C, #F97316, #F59E0B)',
            'linear-gradient(135deg, #2563EB, #0284C7, #06B6D4)'
        ]
    },
    instructor: {
        sidebarBg:       'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
        sidebarBorder:   '#E2E8F0',
        accentColor:     '#059669',
        accentColorRgb:  '5,150,105',
        secondaryColor:  '#0284C7',
        avatarBg:        '#059669',
        avatarBorder:    '#34D399',
        logoBorder:      '#A7F3D0',
        logoShadow:      'rgba(5,150,105,0.18)',
        badgeBg:         'rgba(16,185,129,0.12)',
        badgeColor:      '#047857',
        badgeText:       'Teacher',
        bgSoft:          '#F5F7FB',
        borderLight:     '#E2E8F0',
        gradientPrimary: 'linear-gradient(90deg, #047857, #059669, #0284C7)',
        gradientWelcome: 'linear-gradient(125deg, #065F46 0%, #059669 50%, #0284C7 100%)',
        gradientHero:    'linear-gradient(125deg, #065F46 0%, #059669 50%, #0284C7 100%)',
        gradientActive:  'linear-gradient(95deg, rgba(16,185,129,0.12), rgba(14,165,233,0.06))',
        activeBorder:    '#059669',
        activeIcon:      '#059669',
        activeText:      '#065F46',
        dividerGradient: 'linear-gradient(90deg, transparent, #CBD5E1, #6EE7B7, transparent)',
        sidebarUserBg:   '#F8FAFC',
        sidebarUserBorder:'#E2E8F0',
        userInfoColor:   '#64748B',
        hoverBg:         'rgba(5,150,105,0.07)',
        iconColor:       '#64748B',
        searchBorder:    '#E2E8F0',
        searchShadow:    'rgba(15,23,42,0.04)',
        searchFocusShadow:'rgba(5,150,105,0.16)',
        shortcutBg:      '#ECFDF5',
        shortcutColor:   '#059669',
        cardBorderColor: '#E2E8F0',
        cardShadow:      'rgba(15,23,42,0.06)',
        cardHoverBorder: '#6EE7B7',
        progressFill:    'linear-gradient(90deg, #059669, #0EA5E9)',
        quickItemBg:     '#F8FAFC',
        glowShadow:      '0 12px 28px rgba(5,150,105,0.18)',
        btnGlowColor:    '#059669',
        statCards: [
            'linear-gradient(135deg, #047857, #10B981, #34D399)',
            'linear-gradient(135deg, #0284C7, #0EA5E9, #38BDF8)',
            'linear-gradient(135deg, #1D4ED8, #2563EB, #0EA5E9)',
            'linear-gradient(135deg, #EA580C, #F97316, #F59E0B)',
            'linear-gradient(135deg, #0D9488, #14B8A6, #0EA5E9)'
        ]
    },
    admin: {
        sidebarBg:       'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)',
        sidebarBorder:   '#E2E8F0',
        accentColor:     '#1D4ED8',
        accentColorRgb:  '29,78,216',
        secondaryColor:  '#EA580C',
        avatarBg:        '#1E40AF',
        avatarBorder:    '#F97316',
        logoBorder:      '#FED7AA',
        logoShadow:      'rgba(29,78,216,0.18)',
        badgeBg:         'rgba(249,115,22,0.12)',
        badgeColor:      '#C2410C',
        badgeText:       'Admin',
        bgSoft:          '#F5F7FB',
        borderLight:     '#E2E8F0',
        gradientPrimary: 'linear-gradient(90deg, #1E3A8A, #1D4ED8, #F97316)',
        gradientWelcome: 'linear-gradient(125deg, #1E3A8A 0%, #1D4ED8 55%, #0284C7 100%)',
        gradientHero:    'linear-gradient(125deg, #1E3A8A 0%, #1D4ED8 55%, #0284C7 100%)',
        gradientActive:  'linear-gradient(95deg, rgba(29,78,216,0.11), rgba(249,115,22,0.06))',
        activeBorder:    '#1D4ED8',
        activeIcon:      '#1D4ED8',
        activeText:      '#1E3A8A',
        dividerGradient: 'linear-gradient(90deg, transparent, #CBD5E1, #FDBA74, transparent)',
        sidebarUserBg:   '#F8FAFC',
        sidebarUserBorder:'#E2E8F0',
        userInfoColor:   '#64748B',
        hoverBg:         'rgba(29,78,216,0.07)',
        iconColor:       '#64748B',
        searchBorder:    '#E2E8F0',
        searchShadow:    'rgba(15,23,42,0.04)',
        searchFocusShadow:'rgba(29,78,216,0.16)',
        shortcutBg:      '#FFF7ED',
        shortcutColor:   '#C2410C',
        cardBorderColor: '#E2E8F0',
        cardShadow:      'rgba(15,23,42,0.06)',
        cardHoverBorder: '#93C5FD',
        progressFill:    'linear-gradient(90deg, #1D4ED8, #F97316)',
        quickItemBg:     '#F8FAFC',
        glowShadow:      '0 12px 28px rgba(29,78,216,0.18)',
        btnGlowColor:    '#1D4ED8',
        statCards: [
            'linear-gradient(135deg, #1E3A8A, #1D4ED8, #0EA5E9)',
            'linear-gradient(135deg, #059669, #10B981, #34D399)',
            'linear-gradient(135deg, #EA580C, #F97316, #F59E0B)',
            'linear-gradient(135deg, #0284C7, #0EA5E9, #38BDF8)',
            'linear-gradient(135deg, #DC2626, #EF4444, #F97316)'
        ]
    }
};

(function () {
    'use strict';

    /* ─── Immediate: hide page until role theme is ready ─────────────────── */
    var user = getCurrentUser();
    var role = user ? (user.role || 'student').toLowerCase() : null;

    // Inject correct theme CSS IMMEDIATELY to prevent flash of wrong colors
    if (role && ROLE_THEMES_DATA[role]) {
        injectDynamicCSS(role, ROLE_THEMES_DATA[role]);
    }
    document.documentElement.style.visibility = 'hidden';

    /* ─── Role page configuration ────────────────────────────────────────── */
    var ROLE_CONFIG = {
        student: {
            allowed: [
                'courses.html', 'course-detail.html',
                'lessons.html', 'challenges.html', 'submissions.html',
                'editor.html', 'profile.html', 'edit-profile.html',
                'notifications.html', 'settings.html', 'leaderboard.html', 'help.html', 'my_certificate.html'
            ],
            landing: 'courses.html'
        },
        instructor: {
            allowed: [
                'courses.html', 'course-detail.html',
                'lessons.html', 'challenges.html', 'editor.html',
                'submissions.html', 'profile.html', 'edit-profile.html',
                'notifications.html', 'settings.html', 'leaderboard.html', 'admin-certificates.html'
            ],
            landing: 'courses.html'
        },
        admin: {
            allowed: [
                'admin-panel.html', 'courses.html', 'course-detail.html',
                'lessons.html', 'challenges.html', 'editor.html',
                'submissions.html', 'leaderboard.html', 'profile.html',
                'edit-profile.html', 'notifications.html', 'settings.html', 'admin-certificates.html'
            ],
            landing: 'admin-panel.html'
        }
    };

    function getCurrentUser() {
        var raw = localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user');
        if (!raw) return null;
        try { return JSON.parse(raw); } catch (e) { return null; }
    }

    function enforcePageAccess(role, config) {
        var path = window.location.pathname;
        var currentPage = path.substring(path.lastIndexOf('/') + 1) || 'courses.html';
        if (currentPage === '' || currentPage === 'pages') currentPage = 'courses.html';

        // Admin should never see dashboard.html — redirect to admin-panel.html
        if (role === 'admin' && currentPage === 'dashboard.html') {
            window.location.href = 'admin-panel.html';
            return;
        }

        // Non-admin roles should never see dashboard.html — redirect to their landing
        if (role !== 'admin' && currentPage === 'dashboard.html') {
            window.location.href = config.landing || 'courses.html';
            return;
        }

        if (config.allowed && config.allowed.indexOf(currentPage) === -1) {
            window.location.href = config.landing || 'courses.html';
        }
    }

    function applyRoleSidebar() {
        var user = getCurrentUser();
        if (!user) {
            document.documentElement.style.visibility = 'visible';
            return;
        }
        var role = (user.role || 'student').toLowerCase();
        var config = ROLE_CONFIG[role] || ROLE_CONFIG.student;

        enforcePageAccess(role, config);

        var sidebarMenu = document.querySelector('.sidebar-menu');
        if (sidebarMenu) {
            // Check if Certificates link exists, if not add it
            if (!document.querySelector('a[href*="certificate"]')) {
                var certLi = document.createElement('li');
                certLi.className = 'sidebar-item';
                var certUrl = (role === 'student') ? './my_certificate.html' : './admin-certificates.html';
                var certIcon = (role === 'student') ? 'fa-award' : 'fa-certificate';
                
                var isActive = window.location.pathname.includes(certUrl.replace('./', ''));
                certLi.innerHTML = `<a href="${certUrl}" class="${isActive ? 'active' : ''}"><i class="fas ${certIcon}"></i> Certificates</a>`;
                
                // Insert right after Leaderboard or Challenges
                var leaderboardLi = Array.from(sidebarMenu.children).find(el => el.innerHTML.includes('Leaderboard'));
                if (leaderboardLi) {
                    leaderboardLi.after(certLi);
                } else {
                    sidebarMenu.appendChild(certLi);
                }
            }
        }

        var sidebarItems = document.querySelectorAll('.sidebar-item a');
        sidebarItems.forEach(function (link) {
            var href = link.getAttribute('href') || '';
            var page = href.replace('./', '').replace('../pages/', '').split('?')[0].split('#')[0];
            if (href === '#' || page === '' || page === '#') return;

            // Hide dashboard link for everyone (replaced by role-specific landing)
            if (page === 'dashboard.html') {
                link.parentElement.style.display = 'none';
                return;
            }

            // Hide help.html from admin sidebar
            if (role === 'admin' && page === 'help.html') {
                link.parentElement.style.display = 'none';
                return;
            }

            if (config.allowed && config.allowed.indexOf(page) === -1) {
                link.parentElement.style.display = 'none';
            }
        });

        var fullName = user.full_name || user.name || user.username || 'User';
        var username = user.username || 'user';

        document.querySelectorAll('#sidebarName, #sidebarUserName').forEach(function(el) {
            el.textContent = fullName;
        });
        document.querySelectorAll('#sidebarUsername, #sidebarUserUsername').forEach(function(el) {
            el.textContent = '@' + username;
        });

        var hdrEl = document.getElementById('headerUserName');
        if (hdrEl) hdrEl.textContent = fullName.split(' ')[0];

        var theme = ROLE_THEMES_DATA[role] || ROLE_THEMES_DATA.student;
        var initials = fullName.split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
        if (initials.length === 0) initials = 'U';
        var avatarSvg = 'data:image/svg+xml,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 46 46">' +
            '<circle cx="23" cy="23" r="23" fill="' + theme.avatarBg + '"/>' +
            '<text x="23" y="31" text-anchor="middle" font-size="18" fill="white" font-family="Inter" font-weight="600">' +
            initials + '</text></svg>'
        );
        document.querySelectorAll('.user-avatar-sm, .user-avatar').forEach(function(el) {
            if (el.tagName === 'IMG') el.src = avatarSvg;
        });

        // Add Course button — only for instructor and admin
        var addCourseBtn = document.getElementById('addCourseBtn');
        if (addCourseBtn) {
            addCourseBtn.style.display = (role === 'instructor' || role === 'admin') ? '' : 'none';
        }

        // Add Challenge button — only for admin
        var addChallengeBtn = document.getElementById('addChallengeBtn');
        if (addChallengeBtn) {
            addChallengeBtn.style.display = (role === 'admin') ? '' : 'none';
        }

        // Add Module button — only for instructor and admin
        var addModuleBtn = document.getElementById('addModuleBtn');
        if (addModuleBtn) {
            addModuleBtn.style.display = (role === 'instructor' || role === 'admin') ? 'inline-flex' : 'none';
        }

        var userInfoSm = document.querySelector('.user-info-sm');
        if (userInfoSm && !userInfoSm.querySelector('.role-badge-added')) {
            var roleBadge = document.createElement('span');
            roleBadge.className = 'role-badge-added';
            roleBadge.style.cssText = 'display:inline-block;font-size:0.65rem;padding:2px 8px;border-radius:8px;margin-left:6px;font-weight:600;text-transform:capitalize;background:' + theme.badgeBg + ';color:' + theme.badgeColor + ';';
            roleBadge.textContent = theme.badgeText;
            var p = userInfoSm.querySelector('p');
            if (p) {
                p.style.display = 'inline-block';
                p.parentNode.insertBefore(roleBadge, p.nextSibling);
            } else {
                userInfoSm.appendChild(roleBadge);
            }
        }

        applyFullTheme(role);
        
        // Hide hardcoded badges initially
        document.querySelectorAll('.badge-count, .badge-danger').forEach(function(el) {
            el.style.display = 'none';
        });
        
        loadNotificationCount(username);

        document.documentElement.style.visibility = 'visible';
    }

    function applyFullTheme(role) {
        var theme = ROLE_THEMES_DATA[role] || ROLE_THEMES_DATA.student;
        var root = document.documentElement;

        root.style.setProperty('--accent', theme.accentColor);
        root.style.setProperty('--primary-teal', theme.secondaryColor);
        root.style.setProperty('--secondary-slate', theme.secondaryColor);
        root.style.setProperty('--bg-soft', theme.bgSoft);
        root.style.setProperty('--border-light', theme.borderLight);
        root.style.setProperty('--gradient-primary', theme.gradientPrimary);
        root.style.setProperty('--shadow-glow', theme.glowShadow);

        document.body.style.background = theme.bgSoft;

        var sidebar = document.querySelector('.sidebar');
        if (sidebar) {
            sidebar.style.setProperty('background', theme.sidebarBg, 'important');
            sidebar.style.borderRightColor = theme.sidebarBorder;
        }

        document.querySelectorAll('.sidebar-logo').forEach(function(el) {
            if (el.tagName === 'IMG') {
                el.style.borderColor = theme.logoBorder;
                el.style.boxShadow = '0 6px 18px ' + theme.logoShadow;
            }
        });

        document.querySelectorAll('.sidebar-user').forEach(function(el) {
            el.style.background = theme.sidebarUserBg;
            el.style.borderColor = theme.sidebarUserBorder;
        });

        document.querySelectorAll('.user-avatar-sm').forEach(function(el) {
            el.style.borderColor = theme.avatarBorder;
        });

        document.querySelectorAll('.user-info-sm p').forEach(function(el) {
            el.style.color = theme.userInfoColor;
        });

        document.querySelectorAll('.sidebar-item a i').forEach(function(el) {
            if (!el.closest('.active')) {
                el.style.color = theme.iconColor;
            }
        });

        document.querySelectorAll('.sidebar-item a.active').forEach(function(el) {
            el.style.background = theme.gradientActive;
            el.style.borderLeftColor = theme.activeBorder;
            var icon = el.querySelector('i');
            if (icon) icon.style.color = theme.activeIcon;
        });

        document.querySelectorAll('.sidebar-divider').forEach(function(el) {
            el.style.background = theme.dividerGradient;
        });

        document.querySelectorAll('.sidebar-item a').forEach(function(link) {
            link.addEventListener('mouseenter', function() {
                if (!this.classList.contains('active')) {
                    this.style.background = theme.hoverBg;
                }
            });
            link.addEventListener('mouseleave', function() {
                if (!this.classList.contains('active')) {
                    this.style.background = '';
                }
            });
        });

        var statCards = document.querySelectorAll('.stat-card');
        if (statCards.length && theme.statCards) {
            statCards.forEach(function(card, i) {
                if (theme.statCards[i]) {
                    card.style.setProperty('background', theme.statCards[i], 'important');
                }
            });
        }

        var welcomeBlock = document.querySelector('.welcome-block');
        if (welcomeBlock) {
            welcomeBlock.style.setProperty('background', theme.gradientWelcome, 'important');
            welcomeBlock.style.boxShadow = '0 28px 36px -16px rgba(' + theme.accentColorRgb + ',0.4)';
        }

        document.querySelectorAll('.hero-section, .page-hero').forEach(function(el) {
            el.style.setProperty('background', theme.gradientHero, 'important');
        });

        document.querySelectorAll('.page-title h1, h1.gradient-text, .main > .top-bar h1').forEach(function(el) {
            el.style.background = theme.gradientPrimary;
            el.style.webkitBackgroundClip = 'text';
            el.style.webkitTextFillColor = 'transparent';
            el.style.backgroundClip = 'text';
        });

        var btnGlow = document.querySelector('.btn-glow');
        if (btnGlow) {
            btnGlow.style.borderColor = theme.accentColor;
            btnGlow.style.color = theme.btnGlowColor;
        }

        document.querySelectorAll('.search-input').forEach(function(el) {
            el.style.borderColor = theme.searchBorder;
            el.style.boxShadow = '0 6px 16px ' + theme.searchShadow;
        });

        document.querySelectorAll('.search-wrapper i').forEach(function(el) {
            el.style.color = theme.accentColor;
        });

        document.querySelectorAll('.search-shortcut').forEach(function(el) {
            el.style.background = theme.shortcutBg;
            el.style.color = theme.shortcutColor;
        });

        document.querySelectorAll('.user-avatar').forEach(function(el) {
            el.style.borderColor = theme.accentColor;
        });

        document.querySelectorAll('.card').forEach(function(el) {
            el.style.borderColor = theme.cardBorderColor;
            el.style.boxShadow = '0 18px 32px -12px ' + theme.cardShadow;
        });

        document.querySelectorAll('.card-header a').forEach(function(el) {
            el.style.color = theme.accentColor;
        });

        document.querySelectorAll('.progress-fill').forEach(function(el) {
            el.style.background = theme.progressFill;
        });

        document.querySelectorAll('.progress-percent').forEach(function(el) {
            el.style.color = theme.accentColor;
        });

        document.querySelectorAll('.quick-item i').forEach(function(el) {
            el.style.color = theme.accentColor;
        });

        document.querySelectorAll('.quick-item').forEach(function(el) {
            el.style.background = theme.quickItemBg;
        });

        document.querySelectorAll('.btn-outline').forEach(function(el) {
            el.style.borderColor = theme.accentColor;
            el.style.color = theme.accentColor;
        });

        document.querySelectorAll('.user-menu').forEach(function(el) {
            el.style.borderColor = theme.borderLight;
        });

        document.querySelectorAll('.user-dropdown a').forEach(function(el) {
            el.addEventListener('mouseenter', function() {
                this.style.background = 'rgba(' + theme.accentColorRgb + ',0.1)';
            });
            el.addEventListener('mouseleave', function() {
                this.style.background = '';
            });
        });

        document.querySelectorAll('.course-icon').forEach(function(el) {
            el.style.background = theme.shortcutBg;
        });

        document.querySelectorAll('.achievement-icon').forEach(function(el) {
            if (role === 'student') {
                el.style.background = 'linear-gradient(145deg, #1D4ED8, #0EA5E9)';
            } else if (role === 'instructor') {
                el.style.background = 'linear-gradient(145deg, #059669, #10B981)';
            } else if (role === 'admin') {
                el.style.background = 'linear-gradient(145deg, #EA580C, #F59E0B)';
            }
        });

        document.querySelectorAll('.notification-item.unread, .notification-item[data-read="false"]').forEach(function(el) {
            el.style.borderLeftColor = theme.accentColor;
        });

        document.querySelectorAll('.filter-btn.active, .tab-btn.active').forEach(function(el) {
            el.style.background = theme.accentColor;
        });

        document.querySelectorAll('.profile-avatar-border, .avatar-border').forEach(function(el) {
            el.style.borderColor = theme.accentColor;
        });

        document.querySelectorAll('.badge-primary').forEach(function(el) {
            el.style.background = theme.accentColor;
        });

        // Fix modal form-label colors to use readable dark color
        document.querySelectorAll('.form-label').forEach(function(el) {
            el.style.color = '#1e293b';
        });

        injectDynamicCSS(role, theme);
    }

    function injectDynamicCSS(role, theme) {
        var existing = document.getElementById('role-theme-css');
        if (existing) existing.remove();

        var css = document.createElement('style');
        css.id = 'role-theme-css';
        css.textContent =
            ':root { --accent: ' + theme.accentColor + ' !important; --bg-soft: ' + theme.bgSoft + ' !important; --border-light: ' + theme.borderLight + ' !important; }' +
            'body { background: ' + theme.bgSoft + ' !important; }' +
            '.sidebar { background: ' + theme.sidebarBg + ' !important; border-right: 1px solid ' + theme.sidebarBorder + ' !important; }' +
            '.sidebar-item a { color: #334155 !important; }' +
            '.sidebar-item a:hover { background: ' + theme.hoverBg + ' !important; color: ' + theme.accentColor + ' !important; }' +
            '.sidebar-item a.active { background: ' + theme.gradientActive + ' !important; border-left-color: ' + theme.activeBorder + ' !important; color: ' + (theme.activeText || theme.accentColor) + ' !important; font-weight: 700 !important; }' +
            '.sidebar-item a.active i { color: ' + theme.activeIcon + ' !important; }' +
            '.sidebar-item a i { color: ' + theme.iconColor + '; }' +
            '.sidebar-divider { background: ' + theme.dividerGradient + ' !important; }' +
            '.user-avatar-sm { border-color: ' + theme.avatarBorder + ' !important; }' +
            '.sidebar-logo { border-color: ' + theme.logoBorder + ' !important; box-shadow: 0 6px 18px ' + theme.logoShadow + ' !important; }' +
            '.user-info-sm h4 { color: #0F172A !important; }' +
            '.user-info-sm p { color: ' + theme.userInfoColor + ' !important; }' +
            '.search-input { border-color: ' + theme.searchBorder + ' !important; box-shadow: 0 6px 16px ' + theme.searchShadow + ' !important; }' +
            '.search-input:focus { border-color: ' + theme.accentColor + ' !important; box-shadow: 0 8px 22px -6px ' + theme.searchFocusShadow + ' !important; }' +
            '.search-wrapper i { color: ' + theme.accentColor + ' !important; }' +
            '.search-shortcut { background: ' + theme.shortcutBg + ' !important; color: ' + theme.shortcutColor + ' !important; }' +
            '.user-avatar { border-color: ' + theme.accentColor + ' !important; }' +
            '.card { border-color: ' + theme.cardBorderColor + ' !important; box-shadow: 0 18px 32px -12px ' + theme.cardShadow + ' !important; }' +
            '.card:hover { border-color: ' + theme.cardHoverBorder + ' !important; }' +
            '.card-header a { color: ' + theme.accentColor + ' !important; }' +
            '.progress-fill { background: ' + theme.progressFill + ' !important; }' +
            '.progress-percent { color: ' + theme.accentColor + ' !important; }' +
            '.quick-item { background: ' + theme.quickItemBg + ' !important; }' +
            '.quick-item:hover { border-color: ' + theme.accentColor + ' !important; }' +
            '.quick-item i { color: ' + theme.accentColor + ' !important; }' +
            '.btn-outline { border-color: ' + theme.accentColor + ' !important; color: ' + theme.accentColor + ' !important; }' +
            '.btn-outline:hover { background: ' + theme.accentColor + ' !important; color: white !important; }' +
            '.welcome-block { background: ' + theme.gradientWelcome + ' !important; box-shadow: 0 28px 36px -16px rgba(' + theme.accentColorRgb + ',0.4) !important; }' +
            '.hero-section { background: ' + theme.gradientHero + ' !important; box-shadow: 0 28px 36px -16px rgba(' + theme.accentColorRgb + ',0.4) !important; }' +
            '.page-title h1 { background: ' + theme.gradientPrimary + ' !important; -webkit-background-clip: text !important; -webkit-text-fill-color: transparent !important; background-clip: text !important; }' +
            '.user-menu { border-color: ' + theme.borderLight + ' !important; }' +
            '.user-dropdown a:hover { background: rgba(' + theme.accentColorRgb + ',0.1) !important; }' +
            '.badge-primary { background: ' + theme.accentColor + ' !important; }' +
            '.badge-count { background: #ff4d6d !important; }' +
            '.course-icon { background: ' + theme.shortcutBg + ' !important; }' +
            '.notification-bell i { color: ' + theme.secondaryColor + ' !important; }' +
            '.filter-btn.active, .tab-btn.active { background: ' + theme.accentColor + ' !important; color: white !important; }' +
            '.filter-btn:hover, .tab-btn:hover { background: rgba(' + theme.accentColorRgb + ',0.15) !important; }' +
            'a { color: ' + theme.accentColor + '; }' +
            'a:hover { color: ' + theme.accentColor + '; filter: brightness(1.2); }' +
            '.btn-glow { color: ' + theme.btnGlowColor + ' !important; }' +
            '.stat-card:nth-child(1) { background: ' + theme.statCards[0] + ' !important; }' +
            '.stat-card:nth-child(2) { background: ' + theme.statCards[1] + ' !important; }' +
            '.stat-card:nth-child(3) { background: ' + theme.statCards[2] + ' !important; }' +
            '.stat-card:nth-child(4) { background: ' + theme.statCards[3] + ' !important; }' +
            '.stat-card:nth-child(5) { background: ' + theme.statCards[4] + ' !important; }' +
            '.profile-card .avatar-circle { border-color: ' + theme.accentColor + ' !important; }' +
            '.skill-bar-fill { background: ' + theme.progressFill + ' !important; }' +
            '.edit-btn, .btn-edit { border-color: ' + theme.accentColor + ' !important; color: ' + theme.accentColor + ' !important; }' +
            '.edit-btn:hover, .btn-edit:hover { background: ' + theme.accentColor + ' !important; color: white !important; }' +
            '.settings-btn, .btn-settings { border-color: ' + theme.accentColor + ' !important; color: ' + theme.accentColor + ' !important; }' +
            '.mark-read-btn { background: ' + theme.accentColor + ' !important; }' +
            '.mark-all-btn { border-color: ' + theme.accentColor + ' !important; color: ' + theme.accentColor + ' !important; }' +
            '.mark-all-btn:hover { background: ' + theme.accentColor + ' !important; color: white !important; }' +
            '.notification-item.unread { border-left-color: ' + theme.accentColor + ' !important; }' +
            '.podium-first .podium-bar { background: linear-gradient(to top, #FFD700, #FFA500) !important; }' +
            '.leaderboard-filters select { border-color: ' + theme.searchBorder + ' !important; }' +
            '.leaderboard-filters select:focus { border-color: ' + theme.accentColor + ' !important; }' +
            '.course-card:hover { border-color: ' + theme.accentColor + ' !important; }' +
            '.course-card .btn-enroll { background: ' + theme.accentColor + ' !important; }' +
            '.challenge-card:hover { border-color: ' + theme.accentColor + ' !important; }' +
            '.difficulty-badge { border-color: ' + theme.borderLight + ' !important; }' +
            '.submission-row:hover { background: rgba(' + theme.accentColorRgb + ',0.05) !important; }' +
            '.form-label { color: #1e293b !important; }' +
            '.modal-box .form-label { color: #1e293b !important; }';
        document.head.appendChild(css);
    }

    function loadNotificationCount(username) {
        if (!username) return;
        fetch('/api/notifications?user=' + encodeURIComponent(username))
            .then(function(r) { return r.json(); })
            .then(function(data) {
                if (data.status === 'ok') {
                    var count = data.unread || 0;
                    document.querySelectorAll('.badge-count, .badge-danger').forEach(function(el) {
                        el.textContent = count;
                        el.style.display = count > 0 ? '' : 'none';
                    });
                }
            })
            .catch(function() {});
    }

    window.logout = function() {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyRoleSidebar);
    } else {
        applyRoleSidebar();
    }

    // Safety: if visibility is still hidden after 500ms, show the page
    setTimeout(function() {
        if (document.documentElement.style.visibility === 'hidden') {
            document.documentElement.style.visibility = 'visible';
        }
    }, 500);
})();
