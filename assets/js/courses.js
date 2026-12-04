/**
 * Courses Page — full backend API integration
 * Loads courses from Flask API, supports client-side filtering.
 */

// ── State ─────────────────────────────────────────────────────────────────────
let _allCourses = [];

// ── User ──────────────────────────────────────────────────────────────────────
const _userData = JSON.parse(
    localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
);
const _username = _userData?.username || null;

// ── Helpers ───────────────────────────────────────────────────────────────────
function _esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s || '');
    return d.innerHTML;
}

function _levelBadge(level) {
    const map = { beginner: 'badge-success', intermediate: 'badge-warning', advanced: 'badge-danger' };
    return `<span class="badge ${map[(level || '').toLowerCase()] || ''}">${_esc(level || 'beginner')}</span>`;
}

const _LANG_IMAGES = {
    python: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/python/python-original.svg',
    javascript: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/javascript/javascript-original.svg',
    java: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/java/java-original.svg',
    cpp: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/cplusplus/cplusplus-original.svg',
    csharp: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/csharp/csharp-original.svg',
    typescript: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/typescript/typescript-original.svg',
    react: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/react/react-original.svg',
    html: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/html5/html5-original.svg',
    css: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/css3/css3-original.svg',
    go: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/go/go-original.svg',
    rust: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/rust/rust-plain.svg',
    sql: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/mysql/mysql-original.svg',
};

function _courseThumb(c) {
    if (c.thumbnail_url) {
        return `<img src="${_esc(c.thumbnail_url)}" alt="${_esc(c.title)}"
            style="width:100%;height:100%;object-fit:cover;border-radius:12px;"
            onerror="this.parentElement.innerHTML='<span style=\\'font-size:4rem\\'>' + _fallbackEmoji(this.dataset.title) + '</span>'"
            data-title="${_esc(c.title)}">`;
    }
    const key = ((c.title || '') + ' ' + (c.category || '')).toLowerCase();
    let imgSrc = '';
    if (key.includes('python')) imgSrc = _LANG_IMAGES.python;
    else if (key.includes('javascript') || key.includes(' js ')) imgSrc = _LANG_IMAGES.javascript;
    else if (key.includes('java')) imgSrc = _LANG_IMAGES.java;
    else if (key.includes('c++') || key.includes('cpp')) imgSrc = _LANG_IMAGES.cpp;
    else if (key.includes('c#') || key.includes('csharp')) imgSrc = _LANG_IMAGES.csharp;
    else if (key.includes('typescript') || key.includes(' ts ')) imgSrc = _LANG_IMAGES.typescript;
    else if (key.includes('react')) imgSrc = _LANG_IMAGES.react;
    else if (key.includes('html')) imgSrc = _LANG_IMAGES.html;
    else if (key.includes('css')) imgSrc = _LANG_IMAGES.css;
    else if (key.includes('go') || key.includes('golang')) imgSrc = _LANG_IMAGES.go;
    else if (key.includes('rust')) imgSrc = _LANG_IMAGES.rust;
    else if (key.includes('sql') || key.includes('database')) imgSrc = _LANG_IMAGES.sql;
    else imgSrc = _LANG_IMAGES.python;

    return `<img src="${imgSrc}" alt="${_esc(c.title)}"
        style="width:80px;height:80px;object-fit:contain;filter:drop-shadow(0 4px 12px rgba(29,78,216,0.22))"
        onerror="this.src='${_LANG_IMAGES.python}'">`;
}

function _buildCourseCard(c) {
    const stars = Math.round(parseFloat(c.rating) || 0);
    const rating = '★'.repeat(Math.max(0, Math.min(5, stars))) + '☆'.repeat(Math.max(0, 5 - stars));
    const price = c.price > 0 ? `$${parseFloat(c.price).toFixed(2)}` : '<span style="color:#10b981;font-weight:700">Free</span>';
    const instructor = _esc(c.instructor_name || c.instructor || 'Instructor');
    const hasBanner = !!c.thumbnail_url;

    const thumbHtml = hasBanner
        ? `<div style="height:160px;border-radius:12px;overflow:hidden;margin-bottom:1rem;position:relative;">
               <img src="${_esc(c.thumbnail_url)}" alt="${_esc(c.title)}"
                    style="width:100%;height:100%;object-fit:cover;"
                    onerror="this.parentElement.innerHTML='<div style=\\'height:160px;background:linear-gradient(135deg,#EFF6FF,#E0F2FE);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:4rem;\\'>📚</div>'">
               <div style="position:absolute;inset:0;background:linear-gradient(to bottom,transparent 55%,rgba(15,23,42,0.32));border-radius:12px;"></div>
           </div>`
        : `<div style="height:160px;background:linear-gradient(135deg,#EFF6FF,#E0F2FE);border-radius:12px;margin-bottom:1rem;display:flex;align-items:center;justify-content:center;">
               ${_courseThumb(c)}
           </div>`;

    return `
    <div class="card course-card"
         style="cursor:pointer;transition:transform 0.2s,box-shadow 0.2s;padding:0;overflow:hidden;"
         data-title="${_esc(c.title).toLowerCase()}"
         data-level="${(c.level || '').toLowerCase()}"
         data-category="${(c.category || '').toLowerCase()}"
         onclick="window.location.href='./course-detail.html?id=${c.id}'"
         onmouseenter="this.style.transform='translateY(-4px)';this.style.boxShadow='0 12px 32px rgba(29,78,216,0.14)'"
         onmouseleave="this.style.transform='';this.style.boxShadow=''">
        ${thumbHtml}
        <div style="padding:1rem 1.25rem 1.25rem;">
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.6rem;">
                ${_levelBadge(c.level)}
                ${c.students_count > 1000 ? '<span class="badge badge-success">Popular</span>' : ''}
            </div>
            <h3 style="margin:0 0 0.4rem;font-size:1rem;line-height:1.4;color:var(--color-gray-900)">${_esc(c.title)}</h3>
            <p style="color:var(--color-gray-500);font-size:0.8rem;margin-bottom:0.75rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${_esc(c.description || '')}</p>
            <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;font-size:0.8rem;color:var(--color-gray-500);">
                <span style="color:#f59e0b">${rating}</span>
                ${c.students_count ? `<span>· ${Number(c.students_count).toLocaleString()} students</span>` : ''}
                ${c.duration_hours ? `<span>· ${c.duration_hours}h</span>` : ''}
            </div>
            <div style="font-size:0.8rem;color:var(--color-gray-500);margin-bottom:1rem;">👨‍🏫 ${instructor}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(0,0,0,0.07);padding-top:0.75rem;">
                <strong style="color:var(--accent);font-size:1.05rem">${price}</strong>
                <button class="btn btn-primary" style="padding:0.4rem 1.1rem;font-size:0.82rem"
                        onclick="event.stopPropagation();window.location.href='./course-detail.html?id=${c.id}'">
                    Enroll Now
                </button>
            </div>
        </div>
    </div>`;
}

function _renderCourses(list) {
    const grid = document.getElementById('coursesGrid');
    const noResults = document.getElementById('noResults');
    const placeholder = document.getElementById('coursesLoadingPlaceholder');
    if (!grid) return;

    if (placeholder) placeholder.remove();

    if (!list.length) {
        grid.style.display = 'none';
        if (noResults) noResults.style.display = 'block';
        return;
    }

    if (noResults) noResults.style.display = 'none';
    grid.style.display = '';
    grid.innerHTML = list.map(_buildCourseCard).join('');
}

function _fmtNum(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K';
    return String(n);
}

function _animateValue(el, target, duration) {
    const start = 0;
    const startTime = performance.now();
    const isFloat = String(target).includes('.');
    function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = isFloat
            ? (start + (parseFloat(target) - start) * eased).toFixed(1)
            : Math.round(start + (parseFloat(target) - start) * eased);
        el.textContent = isFloat ? current : _fmtNum(Number(current));
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = isFloat ? target : _fmtNum(Number(target));
    }
    requestAnimationFrame(step);
}

function _renderStats(courses) {
    const total = courses.length;
    const students = courses.reduce((s, c) => s + (parseInt(c.students_count) || 0), 0);
    const avgRating = total
        ? (courses.reduce((s, c) => s + parseFloat(c.rating || 0), 0) / total).toFixed(1)
        : '0.0';
    const categories = new Set(courses.map(c => (c.category || '').trim().toLowerCase()).filter(Boolean)).size;

    const elCourses = document.getElementById('statCourses');
    const elStudents = document.getElementById('statStudents');
    const elRating = document.getElementById('statRating');
    const elCategories = document.getElementById('statCategories');

    if (elCourses) _animateValue(elCourses, total, 900);
    if (elStudents) _animateValue(elStudents, students, 1100);
    if (elRating) _animateValue(elRating, avgRating, 800);
    if (elCategories) _animateValue(elCategories, categories, 700);
}

function filterCourses() {
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const level = (document.getElementById('levelFilter')?.value || '').toLowerCase();
    const category = (document.getElementById('categoryFilter')?.value || '').toLowerCase();

    const filtered = _allCourses.filter(c => {
        const title = (c.title || '').toLowerCase();
        const desc = (c.description || '').toLowerCase();

        if (search && !title.includes(search) && !desc.includes(search)) return false;
        if (level && (c.level || '').toLowerCase() !== level) return false;
        if (category && (c.category || '').toLowerCase() !== category) return false;
        return true;
    });

    _renderCourses(filtered);
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {

    // Sidebar toggle
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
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

    // Sidebar user info
    if (_userData) {
        const firstName = (_userData.full_name || _userData.name || _userData.username || 'User').split(' ')[0];
        const nameEl = document.getElementById('sidebarUserName');
        const unameEl = document.getElementById('sidebarUserUsername');
        const hdrEl = document.getElementById('headerUserName');
        if (nameEl) nameEl.textContent = (_userData.full_name || _userData.name || 'User');
        if (unameEl) unameEl.textContent = '@' + (_userData.username || 'user');
        if (hdrEl) hdrEl.textContent = firstName;
    }

    // Notification bell
    document.getElementById('notificationBell')?.addEventListener('click', () => {
        window.location.href = './notifications.html';
    });

    // Search keyboard shortcut
    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('globalSearch')?.focus();
        }
    });

    // Global search bar
    document.getElementById('globalSearch')?.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            const q = this.value.trim();
            if (q) {
                const searchInput = document.getElementById('searchInput');
                if (searchInput) {
                    searchInput.value = q;
                    filterCourses();
                }
            }
        }
    });

    // Attach filter listeners
    document.getElementById('searchInput')?.addEventListener('input', filterCourses);
    document.getElementById('levelFilter')?.addEventListener('change', filterCourses);
    document.getElementById('categoryFilter')?.addEventListener('change', filterCourses);

    // Load courses from API
    try {
        const res = await window.API.courses.list();
        _allCourses = res.courses || [];
        _renderStats(_allCourses);
        if (_allCourses.length > 0) {
            _renderCourses(_allCourses);
        } else {
            const placeholder = document.getElementById('coursesLoadingPlaceholder');
            if (placeholder) placeholder.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:#9ca3af;"><div style="font-size:3rem;margin-bottom:1rem;">📚</div><p>No courses yet. Be the first to add one!</p></div>';
        }
    } catch (e) {
        console.warn('Courses API offline — keeping static content.', e);
        const placeholder = document.getElementById('coursesLoadingPlaceholder');
        if (placeholder) placeholder.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:#9ca3af;"><div style="font-size:3rem;margin-bottom:1rem;">⚡</div><p>Could not connect to server. Please make sure the backend is running.</p></div>';
    }
});

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}

function openAddCourseModal() {
    document.getElementById('addCourseModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeAddCourseModal() {
    document.getElementById('addCourseModal').style.display = 'none';
    document.body.style.overflow = '';
    document.getElementById('addCourseFeedback').style.display = 'none';
    document.getElementById('addCourseForm').reset();
    document.getElementById('thumbnailPreview').style.display = 'none';
}

function _showModalFeedback(msg, type) {
    const el = document.getElementById('addCourseFeedback');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)';
    el.style.color = type === 'success' ? '#059669' : '#dc2626';
    el.style.border = `1px solid ${type === 'success' ? '#059669' : '#dc2626'}`;
}

document.addEventListener('DOMContentLoaded', function () {
    const thumbnailInput = document.getElementById('newCourseThumbnail');
    if (thumbnailInput) {
        thumbnailInput.addEventListener('input', function () {
            const url = this.value.trim();
            const preview = document.getElementById('thumbnailPreview');
            const img = document.getElementById('thumbnailImg');
            if (url) {
                img.src = url;
                preview.style.display = 'block';
                img.onerror = () => { preview.style.display = 'none'; };
            } else {
                preview.style.display = 'none';
            }
        });
    }

    const addCourseForm = document.getElementById('addCourseForm');
    if (addCourseForm) {
        addCourseForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const btn = document.getElementById('saveCourseBtn');
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

            const data = {
                title: document.getElementById('newCourseTitle')?.value.trim(),
                description: document.getElementById('newCourseDesc')?.value.trim(),
                level: document.getElementById('newCourseLevel')?.value,
                category: document.getElementById('newCourseCategory')?.value.trim() || 'General',
                thumbnail_url: document.getElementById('newCourseThumbnail')?.value.trim() || '',
                price: parseFloat(document.getElementById('newCoursePrice')?.value || 0),
                duration_hours: parseFloat(document.getElementById('newCourseDuration')?.value || 0),
                username: _username || '',
            };

            if (!data.title || !data.description) {
                _showModalFeedback('Title and description are required.', 'error');
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Course'; }
                return;
            }

            try {
                const res = await window.API.courses.create(data);
                _showModalFeedback(res.message || 'Course created successfully!', 'success');
                setTimeout(async () => {
                    closeAddCourseModal();
                    const reload = await window.API.courses.list();
                    _allCourses = reload.courses || [];
                    _renderStats(_allCourses);
                    _renderCourses(_allCourses);
                }, 1200);
            } catch (err) {
                _showModalFeedback(err.message || 'Failed to create course.', 'error');
            } finally {
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Course'; }
            }
        });
    }

    document.getElementById('addCourseModal')?.addEventListener('click', function (e) {
        if (e.target === this) closeAddCourseModal();
    });
});

document.addEventListener('DOMContentLoaded', function () {
    if (_userData) {
        var role = (_userData.role || 'student').toLowerCase();
        var btn = document.getElementById('addCourseBtn');
        if (btn && (role === 'instructor' || role === 'admin')) {
            btn.style.display = '';
        }
    }
});
