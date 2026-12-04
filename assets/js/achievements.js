/**
 * Achievement/Badge System
 * Animated badges with glow effects and unlock notifications
 * Fetches from /api/achievements endpoint
 */
(function () {
    'use strict';

    var BADGE_DEFS = {
        'first_login':        { icon: '🚀', name: 'First Launch',        desc: 'Logged in for the first time', color: '#1D4ED8' },
        'first_submission':   { icon: '📝', name: 'First Submission',    desc: 'Submitted your first code', color: '#10b981' },
        'five_submissions':   { icon: '⚡', name: 'Code Warrior',        desc: 'Submitted 5 solutions', color: '#f59e0b' },
        'ten_submissions':    { icon: '🔥', name: 'Unstoppable',         desc: 'Submitted 10 solutions', color: '#ef4444' },
        'twenty_submissions': { icon: '💎', name: 'Diamond Coder',       desc: 'Submitted 20 solutions', color: '#0EA5E9' },
        'first_course':       { icon: '📚', name: 'Scholar',             desc: 'Enrolled in your first course', color: '#2563EB' },
        'three_courses':      { icon: '🎓', name: 'Knowledge Seeker',    desc: 'Enrolled in 3 courses', color: '#1D4ED8' },
        'streak_3':           { icon: '🔥', name: '3-Day Streak',        desc: 'Coded for 3 consecutive days', color: '#f59e0b' },
        'streak_7':           { icon: '⭐', name: '7-Day Streak',        desc: 'Coded for 7 consecutive days', color: '#eab308' },
        'streak_30':          { icon: '👑', name: 'Monthly Champion',    desc: 'Coded for 30 consecutive days', color: '#f59e0b' },
        'speed_demon':        { icon: '⚡', name: 'Speed Demon',         desc: 'Solved a challenge under 5 min', color: '#ef4444' },
        'perfectionist':      { icon: '✨', name: 'Perfectionist',       desc: 'Got 100% on a challenge', color: '#10b981' },
        'night_owl':          { icon: '🦉', name: 'Night Owl',           desc: 'Coded after midnight', color: '#0284C7' },
        'early_bird':         { icon: '🌅', name: 'Early Bird',          desc: 'Coded before 6 AM', color: '#f97316' },
        'century':            { icon: '💯', name: 'Century',             desc: 'Reached 100 points', color: '#ef4444' },
        'social_butterfly':   { icon: '🦋', name: 'Social Butterfly',    desc: 'Updated your profile', color: '#0EA5E9' },
        'helper':             { icon: '🤝', name: 'Helper',              desc: 'Used the AI assistant', color: '#10B981' },
        'explorer':           { icon: '🧭', name: 'Explorer',            desc: 'Visited all platform pages', color: '#1D4ED8' },
    };

    function _injectStyles() {
        if (document.getElementById('achievements-css')) return;
        var style = document.createElement('style');
        style.id = 'achievements-css';
        style.textContent = [
            '@keyframes badgeUnlock { 0% { transform:scale(0) rotate(-180deg); opacity:0; } 50% { transform:scale(1.2) rotate(10deg); } 100% { transform:scale(1) rotate(0); opacity:1; } }',
            '@keyframes badgeGlow { 0%,100% { box-shadow:0 0 8px rgba(29,78,216,0.16); } 50% { box-shadow:0 0 20px rgba(14,165,233,0.32), 0 0 36px rgba(29,78,216,0.12); } }',
            '@keyframes badgeShine { 0% { background-position:-100% 0; } 100% { background-position:200% 0; } }',
            '.badge-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(100px,1fr)); gap:12px; padding:8px 0; }',
            '.badge-item { display:flex; flex-direction:column; align-items:center; gap:6px; padding:14px 8px; border-radius:14px; border:1px solid #e2e8f0; text-align:center; transition:all 0.3s; position:relative; overflow:hidden; cursor:pointer; }',
            '.badge-item:hover { transform:translateY(-4px); border-color:rgba(29,78,216,0.35); box-shadow:0 8px 24px rgba(29,78,216,0.12); }',
            '.badge-item.unlocked { animation:badgeGlow 3s ease-in-out infinite; }',
            '.badge-item.unlocked::after { content:""; position:absolute; top:0; left:0; right:0; bottom:0; background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.4) 50%,transparent 100%); background-size:200% 100%; animation:badgeShine 3s ease-in-out infinite; pointer-events:none; }',
            '.badge-item.locked { opacity:0.35; filter:grayscale(1); }',
            '.badge-item.locked:hover { opacity:0.55; }',
            '.badge-icon { font-size:2rem; line-height:1; }',
            '.badge-name { font-size:0.72rem; font-weight:700; color:#1e293b; line-height:1.2; }',
            '.badge-desc { font-size:0.62rem; color:#94a3b8; line-height:1.2; }',
            '.badge-new { position:absolute; top:4px; right:4px; width:8px; height:8px; background:#ef4444; border-radius:50%; animation:pulse 2s infinite; }',
            '@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }',
        ].join('\n');
        document.head.appendChild(style);
    }

    function renderBadges(containerId, userAchievements) {
        _injectStyles();
        var container = document.getElementById(containerId);
        if (!container) return;

        var unlockedSet = {};
        var newSet = {};
        if (userAchievements && userAchievements.length) {
            userAchievements.forEach(function (ua) {
                unlockedSet[ua.achievement_key] = true;
                if (ua.is_new) newSet[ua.achievement_key] = true;
            });
        }

        var html = '<div class="badge-grid">';
        var keys = Object.keys(BADGE_DEFS);
        keys.forEach(function (key) {
            var badge = BADGE_DEFS[key];
            var unlocked = !!unlockedSet[key];
            var isNew = !!newSet[key];

            html += '<div class="badge-item ' + (unlocked ? 'unlocked' : 'locked') + '" title="' + _esc(badge.desc) + '" style="' + (unlocked ? 'border-color:' + badge.color + '33;background:' + badge.color + '08;' : '') + '">';
            if (isNew) html += '<div class="badge-new"></div>';
            html += '<div class="badge-icon">' + badge.icon + '</div>';
            html += '<div class="badge-name">' + _esc(badge.name) + '</div>';
            if (unlocked) {
                html += '<div class="badge-desc" style="color:' + badge.color + ';">Unlocked!</div>';
            } else {
                html += '<div class="badge-desc">' + _esc(badge.desc) + '</div>';
            }
            html += '</div>';
        });
        html += '</div>';

        var unlockedCount = Object.keys(unlockedSet).length;
        var totalCount = keys.length;

        container.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                    '<div style="font-size:0.85rem;font-weight:700;color:#1e293b;">' + unlockedCount + '/' + totalCount + ' Unlocked</div>' +
                '</div>' +
                '<div style="flex:1;max-width:200px;height:6px;background:#e5e7eb;border-radius:3px;margin-left:12px;overflow:hidden;">' +
                    '<div style="width:' + ((unlockedCount / totalCount) * 100) + '%;height:100%;background:linear-gradient(90deg,#1D4ED8,#0EA5E9);border-radius:3px;transition:width 1s ease;"></div>' +
                '</div>' +
            '</div>' + html;
    }

    async function loadAndRender(containerId) {
        var userData = JSON.parse(localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null');
        var username = userData ? userData.username : null;

        if (!username) {
            renderBadges(containerId, []);
            return;
        }

        try {
            var res = await fetch('/api/achievements?user=' + encodeURIComponent(username));
            var data = await res.json();
            renderBadges(containerId, data.achievements || []);

            var newOnes = (data.achievements || []).filter(function (a) { return a.is_new; });
            newOnes.forEach(function (a) {
                var badge = BADGE_DEFS[a.achievement_key];
                if (badge && window.Toast) {
                    setTimeout(function () {
                        window.Toast.achievement('Achievement Unlocked!', badge.icon + ' ' + badge.name + ' — ' + badge.desc, 6000);
                    }, 800);
                }
            });
        } catch (e) {
            renderBadges(containerId, []);
        }
    }

    function _esc(s) {
        var d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
    }

    window.Achievements = {
        render: renderBadges,
        load: loadAndRender,
        defs: BADGE_DEFS,
    };
})();
