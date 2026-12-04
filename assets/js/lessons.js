/*!
 * Lessons Page — Full backend integration
 * Loads lesson data from /api/lessons/<id>, renders video, content,
 * module sidebar, progress bar, prev/next navigation.
 */

const _userData = JSON.parse(
    localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
);
const _username = _userData?.username || null;

let _lessonId   = null;
let _prevLesson = null;
let _nextLesson = null;
let _courseId   = null;

// ── Helpers ──────────────────────────────────────────────────────────────────
function _esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s || '');
    return d.innerHTML;
}

function _setText(id, val) {
    const el = document.getElementById(id);
    if (el && val != null) el.textContent = val;
}

function _typeIcon(type) {
    const m = { video: '🎬', article: '📝', quiz: '❓', coding: '💻' };
    return m[type] || '📝';
}

function _typeBadgeClass(type) {
    const m = { video: 'badge-type-video', coding: 'badge-type-coding', article: 'badge-type-article', quiz: 'badge-type-quiz' };
    return m[type] || 'badge-type-article';
}

function _isYouTube(url) {
    return /youtube\.com\/watch|youtu\.be\/|youtube\.com\/embed/.test(url);
}

function _youTubeEmbed(url) {
    let id = '';
    const m1 = url.match(/[?&]v=([^&]+)/);
    const m2 = url.match(/youtu\.be\/([^?]+)/);
    const m3 = url.match(/youtube\.com\/embed\/([^?]+)/);
    if (m1) id = m1[1];
    else if (m2) id = m2[1];
    else if (m3) id = m3[1];
    return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
}

// ── Video Renderer ────────────────────────────────────────────────────────────
function _renderVideo(url) {
    if (!url) return;
    const sec = document.getElementById('videoSection');
    const con = document.getElementById('videoContainer');
    if (!sec || !con) return;

    if (_isYouTube(url)) {
        const embedUrl = _youTubeEmbed(url);
        if (embedUrl) {
            con.innerHTML = `<iframe src="${_esc(embedUrl)}" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>`;
            sec.style.display = '';
            return;
        }
    }

    if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
        con.innerHTML = `<video controls src="${_esc(url)}"></video>`;
        sec.style.display = '';
        return;
    }

    con.innerHTML = `
        <a class="video-placeholder-btn" href="${_esc(url)}" target="_blank" rel="noopener">
            <div class="play-circle">▶</div>
            <span class="video-ext-label"><i class="fas fa-external-link-alt"></i> Open Video</span>
        </a>`;
    sec.style.display = '';
}

// ── Module Sidebar Renderer ───────────────────────────────────────────────────
function _renderSidebar(modules, currentLessonId) {
    const el = document.getElementById('moduleSidebar');
    if (!el) return;

    if (!modules || !modules.length) {
        el.innerHTML = '<p style="color:#9ca3af;font-size:0.9rem;">No curriculum available.</p>';
        return;
    }

    let html = '';
    let activeModIdx = 0;
    modules.forEach((mod, i) => {
        const hasActive = (mod.lessons || []).some(l => l.id === currentLessonId);
        if (hasActive) activeModIdx = i;
    });

    modules.forEach((mod, i) => {
        const lessons = mod.lessons || [];
        const isOpen  = i === activeModIdx;
        const lesHtml = lessons.map(l => {
            const isActive = l.id === currentLessonId;
            const isDone   = l.completed;
            let cls = 'les-link';
            if (isActive) cls += ' active-lesson';
            else if (isDone) cls += ' done-lesson';
            return `<a href="./lessons.html?lesson=${l.id}" class="${cls}">
                <span class="les-icon">${_typeIcon(l.type)}</span>
                <span style="flex:1;line-height:1.4;">${_esc(l.title)}</span>
                ${l.duration_minutes ? `<span style="font-size:0.75rem;color:#9ca3af;">${l.duration_minutes}m</span>` : ''}
                ${isDone && !isActive ? '<span class="les-check">✓</span>' : ''}
                ${isActive ? '<span style="font-size:0.7rem;color:#1D4ED8;margin-left:4px;">●</span>' : ''}
            </a>`;
        }).join('');

        html += `<div class="mod-group">
            <button class="mod-header-btn${isOpen ? ' open' : ''}" onclick="toggleMod(this)">
                <span style="font-size:0.8rem;color:#1D4ED8;font-weight:800;">M${i+1}</span>
                <span style="flex:1;">${_esc(mod.title)}</span>
                <span class="mod-arrow">▶</span>
            </button>
            <div class="mod-lessons${isOpen ? ' open' : ''}">
                ${lesHtml || '<p style="padding:0.3rem 0.6rem;color:#9ca3af;font-size:0.82rem;">No lessons</p>'}
            </div>
        </div>`;
    });

    el.innerHTML = html;
}

// ── Progress Loader ───────────────────────────────────────────────────────────
async function _loadProgress(courseId) {
    if (!_username || !courseId) return;
    try {
        const res = await window.API.progress.get(_username, courseId);
        const pct = res.progress?.progress_percentage || 0;
        const card = document.getElementById('progressSideCard');
        const fill = document.getElementById('progressFill');
        const pctEl = document.getElementById('progressPercent');
        const txtEl = document.getElementById('progressText');
        if (card) card.style.display = '';
        if (pctEl) pctEl.textContent = pct + '%';
        if (fill)  fill.style.width  = pct + '%';
        if (txtEl) txtEl.textContent = `${pct}% of this course completed`;
    } catch (e) {
        console.warn('Progress load failed', e);
    }
}

// ── Mark Complete ─────────────────────────────────────────────────────────────
async function markComplete() {
    if (!_username) {
        alert('Please log in to track your progress.');
        return;
    }
    if (!_lessonId) return;

    const btn = document.getElementById('markCompleteBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

    try {
        await window.API.progress.markComplete(_username, _lessonId);
        if (btn) {
            btn.innerHTML = '<i class="fas fa-check-circle"></i> Completed!';
            btn.classList.add('is-done');
        }
        const badge = document.getElementById('lessonCompletedBadge');
        if (badge) badge.style.display = '';

        await _loadProgress(_courseId);

        const activeLink = document.querySelector('.les-link.active-lesson');
        if (activeLink) {
            activeLink.classList.add('done-lesson');
            const check = document.createElement('span');
            check.className = 'les-check';
            check.textContent = '✓';
            activeLink.appendChild(check);
        }
    } catch (e) {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-check-circle"></i> Mark as Complete'; }
        alert(e.message || 'Failed to mark as complete.');
    }
}

// ── Navigation ────────────────────────────────────────────────────────────────
function goToLesson(dir) {
    const target = dir === 'prev' ? _prevLesson : _nextLesson;
    if (target?.id) {
        window.location.href = `./lessons.html?lesson=${target.id}`;
    }
}

function toggleMod(btn) {
    btn.classList.toggle('open');
    const list = btn.nextElementSibling;
    if (list) list.classList.toggle('open');
}

// ── Main Init ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {

    const sidebar       = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            sidebar.classList.toggle('active');
            sidebarToggle.textContent = sidebar.classList.contains('active') ? '✕' : '☰';
        });
    }

    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 992 && sidebar?.classList.contains('active')
            && !sidebar.contains(e.target) && !sidebarToggle?.contains(e.target)) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '☰';
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 992 && sidebar) {
            sidebar.classList.remove('active');
            if (sidebarToggle) sidebarToggle.textContent = '☰';
        }
    });

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('globalSearch')?.focus();
        }
    });

    document.getElementById('notificationBell')?.addEventListener('click', () => {
        window.location.href = './notifications.html';
    });

    if (_userData) {
        const firstName = (_userData.full_name || _userData.name || _userData.username || 'User').split(' ')[0];
        _setText('sidebarUserName',     _userData.full_name || _userData.name || 'User');
        _setText('sidebarUserUsername', '@' + (_userData.username || 'user'));
        _setText('headerUserName',      firstName);
    }

    const params = new URLSearchParams(window.location.search);
    _lessonId = params.get('lesson') ? parseInt(params.get('lesson')) : null;

    const loadingEl = document.getElementById('lessonLoading');
    const errorEl   = document.getElementById('lessonError');
    const mainEl    = document.getElementById('lessonMain');

    if (!_lessonId) {
        if (loadingEl) loadingEl.style.display = 'none';
        if (errorEl)   errorEl.style.display   = '';
        return;
    }

    try {
        const res    = await window.API.lessons.get(_lessonId, _username);
        const lesson = res.lesson;

        if (!lesson) throw new Error('No lesson data');

        _prevLesson = res.prev_lesson || null;
        _nextLesson = res.next_lesson || null;
        _courseId   = lesson.course_id;

        document.title = `${lesson.title} — KODEX Studio`;
        _setText('pageTitle',        lesson.title);
        _setText('lessonHeroTitle',  lesson.title);
        _setText('breadCrumbModule', lesson.module_title || 'Module');
        _setText('breadCrumbLesson', lesson.title);

        const courseDetailUrl = `./course-detail.html?id=${lesson.course_id}`;
        const breadCourse = document.getElementById('breadCrumbCourse');
        const backLink    = document.getElementById('backToCoursLink');
        if (breadCourse) { breadCourse.textContent = lesson.course_title || 'Course'; breadCourse.href = courseDetailUrl; }
        if (backLink)      backLink.href = courseDetailUrl;

        const typeBadge = document.getElementById('lessonTypeBadge');
        if (typeBadge) {
            typeBadge.className = `lesson-badge ${_typeBadgeClass(lesson.type)}`;
            typeBadge.innerHTML = `${_typeIcon(lesson.type)} ${(lesson.type || 'lesson').charAt(0).toUpperCase() + (lesson.type || 'lesson').slice(1)}`;
        }

        if (lesson.duration_minutes) {
            _setText('lessonDurationBadge', `⏱ ${lesson.duration_minutes} min`);
        }

        if (res.is_completed) {
            const badge = document.getElementById('lessonCompletedBadge');
            if (badge) badge.style.display = '';
            const completeBtn = document.getElementById('markCompleteBtn');
            if (completeBtn) {
                completeBtn.innerHTML = '<i class="fas fa-check-circle"></i> Completed!';
                completeBtn.classList.add('is-done');
                completeBtn.disabled = true;
            }
        }

        if (lesson.video_url) {
            _renderVideo(lesson.video_url);
        }

        const contentEl = document.getElementById('lessonContent');
        if (contentEl) {
            if (lesson.content) {
                contentEl.textContent = '';
                contentEl.innerHTML = '';
                const lines = lesson.content.split('\n');
                lines.forEach(line => {
                    if (line.startsWith('```') || line.endsWith('```')) return;
                    const p = document.createElement('p');
                    p.style.marginBottom = '0.6rem';
                    p.textContent = line;
                    contentEl.appendChild(p);
                });
            } else {
                contentEl.innerHTML = '<p style="color:#9ca3af;font-style:italic;">No written content for this lesson yet.</p>';
            }
        }

        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');

        if (_prevLesson && prevBtn) {
            prevBtn.classList.remove('disabled');
            prevBtn.removeAttribute('disabled');
            prevBtn.title = _prevLesson.title || 'Previous Lesson';
        }

        if (_nextLesson && nextBtn) {
            nextBtn.classList.remove('disabled');
            nextBtn.removeAttribute('disabled');
            nextBtn.title = _nextLesson.title || 'Next Lesson';
        }

        _renderSidebar(res.modules, _lessonId);

        await _loadProgress(_courseId);

        if (loadingEl) loadingEl.style.display = 'none';
        if (mainEl)    mainEl.style.display    = '';

    } catch (e) {
        console.error('Lesson load error', e);
        if (loadingEl) loadingEl.style.display = 'none';
        if (errorEl)   errorEl.style.display   = '';
    }
});

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}
