/**
 * Global Command Palette — VS Code-style (Ctrl+K / Cmd+K)
 * Fuzzy search across pages, courses, challenges, quick actions
 * Keyboard-driven navigation with arrow keys + Enter
 */
(function () {
    'use strict';

    var _overlay = null;
    var _input = null;
    var _results = null;
    var _selectedIdx = -1;
    var _items = [];
    var _visible = false;

    var PAGES = [
        { type: 'page', icon: 'fas fa-chart-pie',       title: 'Dashboard',      url: './dashboard.html',     keywords: 'home stats overview' },
        { type: 'page', icon: 'fas fa-book-open',       title: 'Courses',         url: './courses.html',       keywords: 'learn enroll class' },
        { type: 'page', icon: 'fas fa-bullseye',        title: 'Challenges',      url: './challenges.html',    keywords: 'practice problems solve' },
        { type: 'page', icon: 'fas fa-code',            title: 'Code Editor',     url: './editor.html',        keywords: 'write python coding' },
        { type: 'page', icon: 'fas fa-history',         title: 'Submissions',     url: './submissions.html',   keywords: 'history attempts code' },
        { type: 'page', icon: 'fas fa-trophy',          title: 'Leaderboard',     url: './leaderboard.html',   keywords: 'rank points top' },
        { type: 'page', icon: 'fas fa-graduation-cap',  title: 'Lessons',         url: './lessons.html',       keywords: 'video tutorial module' },
        { type: 'page', icon: 'fas fa-user-circle',     title: 'Profile',         url: './profile.html',       keywords: 'account bio info' },
        { type: 'page', icon: 'fas fa-user-edit',       title: 'Edit Profile',    url: './edit-profile.html',  keywords: 'update name avatar' },
        { type: 'page', icon: 'fas fa-bell',            title: 'Notifications',   url: './notifications.html', keywords: 'alerts messages badge' },
        { type: 'page', icon: 'fas fa-cog',             title: 'Settings',        url: './settings.html',      keywords: 'preferences config theme' },
        { type: 'page', icon: 'fas fa-question-circle', title: 'Help Center',     url: './help.html',          keywords: 'support faq guide' },
    ];

    var ACTIONS = [
        { type: 'action', icon: 'fas fa-play',       title: 'Start Coding',       action: function () { window.location.href = './editor.html'; } },
        { type: 'action', icon: 'fas fa-sign-out-alt', title: 'Logout',           action: function () { if (window.logout) window.logout(); } },
        { type: 'action', icon: 'fas fa-moon',       title: 'Toggle Dark Mode',   action: function () { document.body.classList.toggle('dark-mode'); } },
    ];

    function _fuzzyMatch(text, query) {
        text = text.toLowerCase();
        query = query.toLowerCase();
        if (text.indexOf(query) !== -1) return true;
        var qi = 0;
        for (var ti = 0; ti < text.length && qi < query.length; ti++) {
            if (text[ti] === query[qi]) qi++;
        }
        return qi === query.length;
    }

    function _build() {
        if (_overlay) return;

        _overlay = document.createElement('div');
        _overlay.id = 'cmd-palette-overlay';
        _overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:99998;display:none;align-items:flex-start;justify-content:center;padding-top:min(20vh,160px);';

        var palette = document.createElement('div');
        palette.style.cssText = 'width:min(580px,92vw);background:#fff;border-radius:16px;box-shadow:0 25px 60px rgba(0,0,0,0.3);overflow:hidden;animation:cmdPaletteIn 0.2s cubic-bezier(0.16,1,0.3,1);';

        var header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid #e5e7eb;';
        header.innerHTML = '<i class="fas fa-search" style="color:#9ca3af;font-size:1.1rem"></i>';

        _input = document.createElement('input');
        _input.type = 'text';
        _input.placeholder = 'Search pages, courses, actions...';
        _input.style.cssText = 'flex:1;border:none;outline:none;font-size:1rem;font-family:Inter,system-ui,sans-serif;color:#1e293b;background:transparent;';

        var kbd = document.createElement('kbd');
        kbd.textContent = 'ESC';
        kbd.style.cssText = 'font-size:0.7rem;padding:3px 8px;border-radius:6px;background:#f1f5f9;color:#64748b;border:1px solid #e2e8f0;font-family:Inter,system-ui,sans-serif;';

        header.appendChild(_input);
        header.appendChild(kbd);

        _results = document.createElement('div');
        _results.style.cssText = 'max-height:360px;overflow-y:auto;padding:8px;';

        palette.appendChild(header);
        palette.appendChild(_results);
        _overlay.appendChild(palette);
        document.body.appendChild(_overlay);

        _input.addEventListener('input', function () { _search(this.value); });
        _input.addEventListener('keydown', _handleKeys);
        _overlay.addEventListener('click', function (e) { if (e.target === _overlay) _hide(); });

        var style = document.createElement('style');
        style.textContent = [
            '@keyframes cmdPaletteIn { from { transform:scale(0.95) translateY(-10px); opacity:0; } to { transform:scale(1) translateY(0); opacity:1; } }',
            '.cmd-result { display:flex; align-items:center; gap:12px; padding:10px 14px; border-radius:10px; cursor:pointer; transition:background 0.15s; }',
            '.cmd-result:hover, .cmd-result.selected { background:#f1f5f9; }',
            '.cmd-result .cmd-icon { width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:0.9rem; flex-shrink:0; }',
            '.cmd-result .cmd-title { font-weight:600; font-size:0.9rem; color:#1e293b; }',
            '.cmd-result .cmd-subtitle { font-size:0.75rem; color:#94a3b8; }',
            '.cmd-type-page .cmd-icon { background:rgba(29,78,216,0.1); color:#1D4ED8; }',
            '.cmd-type-action .cmd-icon { background:rgba(16,185,129,0.1); color:#10b981; }',
            '.cmd-type-course .cmd-icon { background:rgba(245,158,11,0.1); color:#f59e0b; }',
            '.cmd-type-challenge .cmd-icon { background:rgba(239,68,68,0.1); color:#ef4444; }',
        ].join('\n');
        document.head.appendChild(style);
    }

    function _search(q) {
        q = (q || '').trim();
        _selectedIdx = -1;

        var allItems = PAGES.concat(ACTIONS);
        if (!q) {
            _items = allItems;
        } else {
            _items = allItems.filter(function (item) {
                return _fuzzyMatch(item.title + ' ' + (item.keywords || ''), q);
            });
        }

        if (q && window.API) {
            _fetchDynamic(q);
        }

        _render();
    }

    function _fetchDynamic(q) {
        if (window.API && window.API.courses) {
            window.API.courses.list().then(function (res) {
                var courses = (res.courses || []).filter(function (c) {
                    return _fuzzyMatch(c.title + ' ' + (c.category || ''), q);
                }).slice(0, 5).map(function (c) {
                    return { type: 'course', icon: 'fas fa-book', title: c.title, subtitle: c.category, url: './course-detail.html?id=' + c.id };
                });

                if (courses.length && _visible) {
                    _items = _items.filter(function (i) { return i.type !== 'course'; }).concat(courses);
                    _render();
                }
            }).catch(function () {});
        }

        if (window.API && window.API.challenges) {
            window.API.challenges.list().then(function (res) {
                var challenges = (res.challenges || []).filter(function (ch) {
                    return _fuzzyMatch(ch.title + ' ' + (ch.category || ''), q);
                }).slice(0, 5).map(function (ch) {
                    return { type: 'challenge', icon: 'fas fa-bullseye', title: ch.title, subtitle: ch.difficulty, url: './editor.html?challenge=' + ch.id };
                });

                if (challenges.length && _visible) {
                    _items = _items.filter(function (i) { return i.type !== 'challenge'; }).concat(challenges);
                    _render();
                }
            }).catch(function () {});
        }
    }

    function _render() {
        if (!_results) return;
        if (!_items.length) {
            _results.innerHTML = '<div style="text-align:center;padding:2rem;color:#94a3b8;"><i class="fas fa-search" style="font-size:2rem;margin-bottom:8px;display:block;opacity:0.3;"></i>No results found</div>';
            return;
        }

        _results.innerHTML = _items.map(function (item, i) {
            var subtitle = item.subtitle || item.type.charAt(0).toUpperCase() + item.type.slice(1);
            return '<div class="cmd-result cmd-type-' + item.type + (i === _selectedIdx ? ' selected' : '') + '" data-idx="' + i + '">' +
                '<div class="cmd-icon"><i class="' + item.icon + '"></i></div>' +
                '<div style="flex:1;min-width:0;"><div class="cmd-title">' + _esc(item.title) + '</div><div class="cmd-subtitle">' + _esc(subtitle) + '</div></div>' +
                (item.url ? '<kbd style="font-size:0.65rem;padding:2px 6px;border-radius:4px;background:#f1f5f9;color:#94a3b8;border:1px solid #e2e8f0;">Enter</kbd>' : '') +
            '</div>';
        }).join('');

        _results.querySelectorAll('.cmd-result').forEach(function (el) {
            el.addEventListener('click', function () {
                _select(parseInt(this.dataset.idx));
            });
        });
    }

    function _handleKeys(e) {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            _selectedIdx = Math.min(_selectedIdx + 1, _items.length - 1);
            _render();
            _scrollToSelected();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            _selectedIdx = Math.max(_selectedIdx - 1, 0);
            _render();
            _scrollToSelected();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (_selectedIdx >= 0) _select(_selectedIdx);
            else if (_items.length) _select(0);
        } else if (e.key === 'Escape') {
            _hide();
        }
    }

    function _scrollToSelected() {
        var sel = _results.querySelector('.selected');
        if (sel) sel.scrollIntoView({ block: 'nearest' });
    }

    function _select(idx) {
        var item = _items[idx];
        if (!item) return;
        _hide();
        if (item.url) {
            window.location.href = item.url;
        } else if (item.action) {
            item.action();
        }
    }

    function _show() {
        _build();
        _visible = true;
        _overlay.style.display = 'flex';
        _input.value = '';
        _search('');
        setTimeout(function () { _input.focus(); }, 50);
    }

    function _hide() {
        if (!_overlay) return;
        _visible = false;
        _overlay.style.display = 'none';
    }

    function _esc(s) {
        var d = document.createElement('div');
        d.textContent = s || '';
        return d.innerHTML;
    }

    document.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            if (_visible) _hide();
            else _show();
        }
    });

    window.CommandPalette = { show: _show, hide: _hide };
})();
