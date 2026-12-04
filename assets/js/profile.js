/**
 * Profile Page — full backend API integration
 * All data loaded dynamically from the database — no hardcoded values.
 */

document.addEventListener('DOMContentLoaded', async function () {

    var sidebar = document.getElementById('sidebar');
    var sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function(e) {
            e.preventDefault(); e.stopPropagation();
            sidebar.classList.toggle('active');
            sidebarToggle.textContent = sidebar.classList.contains('active') ? '\u2715' : '\u2630';
        });
    }
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 992 && sidebar && sidebar.classList.contains('active')
            && !sidebar.contains(e.target) && (!sidebarToggle || !sidebarToggle.contains(e.target))) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '\u2630';
        }
    });
    window.addEventListener('resize', function() {
        if (window.innerWidth > 992 && sidebar) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '\u2630';
        }
    });

    document.getElementById('notificationBell') && document.getElementById('notificationBell').addEventListener('click', function() {
        window.location.href = './notifications.html';
    });

    var userData = JSON.parse(
        localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
    );
    var username = userData ? userData.username : null;
    if (!username) return;

    try {
        var res = await window.API.profile.get(username);
        var profile = res.profile;
        if (!profile) return;

        // === Profile Header ===
        var displayName = profile.name || profile.username || username;
        var nameEl = document.getElementById('profileName');
        var usernameEl = document.getElementById('profileUsername');
        var emailEl = document.getElementById('profileEmail');
        var bioEl = document.getElementById('profileBio');
        var roleEl = document.getElementById('profileRole');

        if (nameEl) nameEl.textContent = displayName;
        if (usernameEl) usernameEl.textContent = '@' + (profile.username || username);
        if (emailEl) emailEl.textContent = profile.email || '';
        if (bioEl) bioEl.textContent = profile.bio || 'No bio set yet.';

        // === Update sidebar & header with real data from API ===
        var sidebarNameEl = document.getElementById('sidebarUserName');
        var sidebarUsernameEl = document.getElementById('sidebarUserUsername');
        var headerNameEl = document.getElementById('headerUserName');
        if (sidebarNameEl) sidebarNameEl.textContent = displayName;
        if (sidebarUsernameEl) sidebarUsernameEl.textContent = '@' + (profile.username || username);
        if (headerNameEl) headerNameEl.textContent = displayName.split(' ')[0];

        // === Sync updated data back to storage ===
        if (userData) {
            userData.full_name = displayName;
            userData.name = displayName;
            userData.email = profile.email || userData.email;
            userData.role = profile.role || userData.role;
            if (localStorage.getItem('smartcode_user')) {
                localStorage.setItem('smartcode_user', JSON.stringify(userData));
            } else {
                sessionStorage.setItem('smartcode_user', JSON.stringify(userData));
            }
        }

        var role = (profile.role || userData.role || 'student').toLowerCase();
        if (roleEl) {
            var roleColors = { admin: '#ef4444', instructor: '#f59e0b', student: '#06b6d4' };
            var roleLabels = { admin: 'Admin', instructor: 'Instructor', student: 'Student' };
            roleEl.innerHTML = '<span style="background:' + (roleColors[role] || '#06b6d4') + '22;color:' + (roleColors[role] || '#06b6d4') + ';padding:4px 14px;border-radius:20px;font-size:0.8rem;font-weight:600">' + (roleLabels[role] || role) + '</span>';
        }

        // === Stats Cards (real data) ===
        var set = function(id, val) {
            var el = document.getElementById(id);
            if (el) el.textContent = String(val);
        };
        set('profileStatSolved', profile.challenges_solved || 0);
        set('profileStatCourses', profile.courses_enrolled || 0);
        set('profileStatPoints', profile.points || 0);
        set('profileStatRank', profile.rank ? '#' + profile.rank : '--');

        // === Avatar (use role theme color) ===
        var avatarEl = document.getElementById('profileAvatar');
        if (avatarEl) {
            var themeData = window.ROLE_THEMES_DATA;
            var avatarColor = (themeData && themeData[role]) ? themeData[role].avatarBg : '#1D4ED8';
            var initials = displayName.split(' ').map(function(w) { return w[0]; }).join('').toUpperCase().slice(0, 2) || 'U';
            avatarEl.src = 'data:image/svg+xml,' + encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">' +
                '<circle cx="50" cy="50" r="50" fill="' + avatarColor + '"/>' +
                '<text x="50" y="65" text-anchor="middle" font-size="36" fill="white" font-family="Inter" font-weight="700">' + initials + '</text></svg>'
            );
        }

        // === Joined Date ===
        var joinedEl = document.getElementById('profileJoined');
        if (joinedEl && profile.created_at) {
            joinedEl.textContent = 'Joined ' + new Date(profile.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
        }

        // === Achievements (computed from real stats) ===
        renderAchievements(profile);

        // === Skills (from real language stats) ===
        renderSkills(profile.lang_stats || []);

        // === Recent Activity (from real submissions) ===
        renderRecentActivity(profile.recent_activity || []);

        // === Challenge Progress & Certificate ===
        if (role === 'student') {
            try {
                var progRes = await window.API.challengeProgress(username);
                var prog = progRes.progress;
                
                // Overwrite Rank stat with Level
                var levelEl = document.getElementById('profileStatRank');
                if (levelEl) levelEl.textContent = 'Level ' + prog.current_level;

                // Optional: Render certificate banner
                if (prog.has_certificate) {
                    var btnHtml = '<a href="./my_certificate.html" style="margin-top:20px;display:inline-block;padding:0.7rem 1.5rem;background:linear-gradient(135deg,#FFD700,#FFA500);color:#000;border-radius:12px;text-decoration:none;font-weight:700;"><i class="fas fa-certificate"></i> View Certificate</a>';
                    
                    // Add to action buttons
                    var btnContainer = document.querySelector('.action-buttons');
                    if (btnContainer) {
                        var el = document.createElement('div');
                        el.innerHTML = btnHtml;
                        btnContainer.appendChild(el.firstElementChild);
                    }
                }
            } catch (e) {
                console.warn("Challenge progress not available.", e);
            }
        } else {
            var statsGrid = document.querySelector('.stats-grid');
            if (statsGrid) statsGrid.style.display = 'none';
            var profileGrid = document.querySelector('.profile-grid');
            if (profileGrid) profileGrid.style.display = 'none';
        }

    } catch (e) {
        console.warn('Profile API offline — using local data.', e);
        // Show empty states when API is offline
        renderAchievements({ challenges_solved: 0, courses_enrolled: 0, points: 0 });
        renderSkills([]);
        renderRecentActivity([]);
    }
});

/**
 * Compute and render achievements based on real user stats
 */
function renderAchievements(profile) {
    var container = document.getElementById('achievementsContainer');
    var countEl = document.getElementById('achievementCount');
    if (!container) return;

    var solved = profile.challenges_solved || 0;
    var courses = profile.courses_enrolled || 0;
    var points = profile.points || 0;

    // Define achievements with conditions
    var achievements = [
        { icon: '🎯', title: 'First Step', desc: 'Solve your first challenge', unlocked: solved >= 1 },
        { icon: '⭐', title: 'Rising Star', desc: 'Solve 5 challenges', unlocked: solved >= 5 },
        { icon: '🏅', title: 'Problem Solver', desc: 'Solve 10 challenges', unlocked: solved >= 10 },
        { icon: '🔥', title: 'On Fire', desc: 'Solve 25 challenges', unlocked: solved >= 25 },
        { icon: '💎', title: 'Code Master', desc: 'Solve 50 challenges', unlocked: solved >= 50 },
        { icon: '🚀', title: '100 Challenges', desc: 'Solve 100 challenges', unlocked: solved >= 100 },
        { icon: '📚', title: 'Learner', desc: 'Enroll in your first course', unlocked: courses >= 1 },
        { icon: '🎓', title: 'Scholar', desc: 'Enroll in 3 courses', unlocked: courses >= 3 },
        { icon: '💰', title: 'Point Collector', desc: 'Earn 100 points', unlocked: points >= 100 },
        { icon: '👑', title: 'Elite Coder', desc: 'Earn 1000 points', unlocked: points >= 1000 },
    ];

    var unlockedCount = achievements.filter(function(a) { return a.unlocked; }).length;
    if (countEl) countEl.textContent = unlockedCount + ' unlocked';

    // Sort: unlocked first, then locked
    achievements.sort(function(a, b) { return (b.unlocked ? 1 : 0) - (a.unlocked ? 1 : 0); });

    container.innerHTML = '';

    if (unlockedCount === 0) {
        container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-soft);opacity:0.7;">' +
            '<div style="font-size:2.5rem;margin-bottom:0.5rem;">🏆</div>' +
            '<p>No achievements yet. Start solving challenges!</p></div>';
        return;
    }

    achievements.forEach(function(ach) {
        var div = document.createElement('div');
        div.className = 'achievement-item';
        if (!ach.unlocked) div.style.opacity = '0.5';
        div.innerHTML =
            '<span class="achievement-icon">' + ach.icon + '</span>' +
            '<div class="achievement-detail">' +
                '<h4>' + ach.title + '</h4>' +
                '<p>' + ach.desc + '</p>' +
            '</div>' +
            (ach.unlocked
                ? '<i class="fas fa-check-circle" style="color: #10b981; margin-left: auto;"></i>'
                : '<i class="fas fa-lock" style="color: var(--text-soft); margin-left: auto;"></i>');
        container.appendChild(div);
    });
}

/**
 * Render skills from real language submission stats
 */
function renderSkills(langStats) {
    var container = document.getElementById('skillsContainer');
    var countEl = document.getElementById('skillsCount');
    if (!container) return;

    if (countEl) countEl.textContent = langStats.length + ' active';

    container.innerHTML = '';

    if (!langStats || langStats.length === 0) {
        container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-soft);opacity:0.7;">' +
            '<div style="font-size:2.5rem;margin-bottom:0.5rem;">📊</div>' +
            '<p>No skills data yet. Submit code to track your skills!</p></div>';
        return;
    }

    var colors = [
        'linear-gradient(90deg, #1D4ED8, #0EA5E9)',
        'linear-gradient(90deg, #059669, #10B981)',
        'linear-gradient(90deg, #F97316, #F59E0B)',
        'linear-gradient(90deg, #0284C7, #38BDF8)',
        'linear-gradient(90deg, #2563EB, #06B6D4)',
        'linear-gradient(90deg, #EF4444, #F97316)',
    ];

    langStats.forEach(function(lang, i) {
        var langName = (lang.language || 'unknown');
        langName = langName.charAt(0).toUpperCase() + langName.slice(1);
        var pct = lang.percent || 0;

        var div = document.createElement('div');
        div.className = 'skill-item';
        div.innerHTML =
            '<div class="skill-header">' +
                '<span class="skill-name">' + langName + '</span>' +
                '<span class="skill-percent">' + pct + '%</span>' +
            '</div>' +
            '<div class="skill-bar">' +
                '<div style="height:8px;border-radius:30px;width:' + pct + '%;background:' + colors[i % colors.length] + ';transition:width 0.8s ease;"></div>' +
            '</div>';
        container.appendChild(div);
    });
}

/**
 * Render recent activity from real submissions
 */
function renderRecentActivity(activities) {
    var container = document.getElementById('recentActivityContainer');
    if (!container) return;

    container.innerHTML = '';

    if (!activities || activities.length === 0) {
        container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-soft);opacity:0.7;grid-column:1/-1;">' +
            '<div style="font-size:2.5rem;margin-bottom:0.5rem;">📝</div>' +
            '<p>No recent activity. Solve a challenge to see your activity here!</p></div>';
        return;
    }

    var gradients = [
        'linear-gradient(145deg, #1D4ED8, #0EA5E9)',
        'linear-gradient(145deg, #059669, #10B981)',
        'linear-gradient(145deg, #F97316, #F59E0B)',
        'linear-gradient(145deg, #0284C7, #38BDF8)',
        'linear-gradient(145deg, #2563EB, #06B6D4)',
    ];

    activities.forEach(function(act, i) {
        var statusBadge = '';
        var icon = '📝';
        if (act.status === 'accepted') {
            statusBadge = '<span class="badge badge-success">Solved</span>';
            icon = '✓';
        } else {
            statusBadge = '<span class="badge badge-danger">Error</span>';
            icon = '✗';
        }

        var timeAgo = getTimeAgo(act.submitted_at);

        var div = document.createElement('div');
        div.style.cssText = 'display:flex;align-items:center;gap:0.8rem;padding:0.8rem;background:var(--bg-soft);border-radius:24px;';
        div.innerHTML =
            '<div style="width:40px;height:40px;border-radius:16px;background:' + gradients[i % gradients.length] + ';display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;">' + icon + '</div>' +
            '<div style="flex:1;">' +
                '<h4 style="font-size:0.9rem;color:var(--text-dark);margin-bottom:0.2rem;">' + (act.challenge_name || 'Challenge') + '</h4>' +
                '<span style="font-size:0.7rem;color:var(--text-soft);">' + timeAgo + ' · ' + (act.language || 'python') + '</span>' +
            '</div>' +
            statusBadge;
        container.appendChild(div);
    });
}

/**
 * Format a date string as a relative "time ago" string
 */
function getTimeAgo(dateStr) {
    if (!dateStr) return '';
    var date = new Date(dateStr);
    var now = new Date();
    var diffMs = now - date;
    var diffMin = Math.floor(diffMs / 60000);
    var diffHr = Math.floor(diffMs / 3600000);
    var diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return diffMin + ' min ago';
    if (diffHr < 24) return diffHr + ' hour' + (diffHr > 1 ? 's' : '') + ' ago';
    if (diffDay < 30) return diffDay + ' day' + (diffDay > 1 ? 's' : '') + ' ago';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}
