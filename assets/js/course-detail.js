/**
 * Course Detail Page — full backend API integration
 */

let _courseId = null;

const _userData = JSON.parse(
    localStorage.getItem('smartcode_user') || sessionStorage.getItem('smartcode_user') || 'null'
);
const _username = _userData?.username || null;
const _userRole = (_userData?.role || 'student').toLowerCase();
const _canManageCourse = (_userRole === 'admin' || _userRole === 'instructor');

function _esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s || '');
    return d.innerHTML;
}

function _showAlert(message, type) {
    let alertDiv = document.getElementById('courseDetailAlert');
    if (!alertDiv) {
        alertDiv = document.createElement('div');
        alertDiv.id = 'courseDetailAlert';
        alertDiv.style.cssText = 'position:fixed;top:80px;right:20px;z-index:9999;padding:1rem 1.5rem;border-radius:12px;font-weight:600;color:#fff;max-width:320px';
        document.body.appendChild(alertDiv);
    }
    alertDiv.textContent = message;
    alertDiv.style.background = type === 'danger' ? 'rgba(239,68,68,0.9)' : 'rgba(16,185,129,0.9)';
    alertDiv.style.display = 'block';
    setTimeout(() => { alertDiv.style.display = 'none'; }, 3500);
}

function _lessonIcon(type) {
    const icons = { video: '🎬', article: '📝', quiz: '❓', coding: '💻' };
    return icons[type] || '📝';
}

let _activeModuleId   = null;
let _activeModuleTitle = '';

function _buildCurriculum(modules) {
    const canEdit = _canManageCourse;

    if (!modules || !modules.length) {
        return `<div style="text-align:center;padding:2rem;color:var(--text-soft);">
            <p>No modules available yet for this course.</p>
            ${canEdit ? `<button onclick="openAddModuleModal()" style="margin-top:1rem;background:linear-gradient(135deg,#1D4ED8,#0EA5E9);color:#fff;border:none;padding:0.6rem 1.2rem;border-radius:8px;font-size:0.9rem;font-weight:700;cursor:pointer;">
                <i class="fas fa-plus-circle"></i> Add First Module
            </button>` : ''}
        </div>`;
    }

    return modules.map((mod, idx) => {
        const lessons   = mod.lessons || [];
        const totalMins = lessons.reduce((s, l) => s + (l.duration_minutes || 0), 0);
        const metaText  = `${lessons.length} lesson${lessons.length !== 1 ? 's' : ''}${totalMins ? ' • ' + totalMins + ' min' : ''}`;

        const lessonsHtml = lessons.map(les => {
            const icon = _lessonIcon(les.type);
            let actionBtn = '';
            if (les.video_url) {
                if (les.type === 'video') {
                    const isYT = /youtu\.?be/.test(les.video_url);
                    actionBtn = `<button onclick="event.preventDefault();event.stopPropagation();openLessonViewer('${_esc(les.video_url)}','${_esc(les.title)}','video')"
                        style="margin-left:auto;background:rgba(255,0,0,0.12);color:#e00;border:none;padding:0.3rem 0.75rem;border-radius:20px;font-size:0.78rem;font-weight:600;cursor:pointer;white-space:nowrap;">
                        ▶ Watch</button>`;
                } else {
                    const isPreviewable = /\.(pdf|png|jpg|jpeg|gif)$/i.test(les.video_url);
                    actionBtn = `
                        <div style="margin-left:auto;display:flex;gap:0.4rem;" onclick="event.stopPropagation()">
                            ${isPreviewable ? `<button onclick="openLessonViewer('${_esc(les.video_url)}','${_esc(les.title)}','file')"
                                style="background:rgba(29,78,216,0.12);color:#1D4ED8;border:none;padding:0.3rem 0.75rem;border-radius:20px;font-size:0.78rem;font-weight:600;cursor:pointer;">
                                👁 View</button>` : ''}
                            <a href="${_esc(les.video_url)}" download
                                style="background:rgba(16,185,129,0.12);color:#059669;border:none;padding:0.3rem 0.75rem;border-radius:20px;font-size:0.78rem;font-weight:600;cursor:pointer;text-decoration:none;">
                                ⬇ Download</a>
                        </div>`;
                }
            }
            return `
            <a href="./lessons.html?lesson=${les.id}" class="lesson-link" style="display:flex;align-items:center;gap:0.5rem;">
                <span class="lesson-icon">${icon}</span>
                <span style="flex:1">${_esc(les.title)}</span>
                ${les.duration_minutes ? `<span style="font-size:0.8rem;color:var(--text-soft)">${les.duration_minutes}m</span>` : ''}
                ${actionBtn}
            </a>`;
        }).join('');

        const addLessonBtn = canEdit
            ? `<div style="padding:0.5rem 0.75rem;border-top:1px solid rgba(0,0,0,0.06);">
                <button onclick="openAddLessonModal(${mod.id}, '${_esc(mod.title).replace(/'/g, "\\'")}')"
                    style="width:100%;background:rgba(29,78,216,0.07);color:#1D4ED8;border:1px dashed rgba(29,78,216,0.35);padding:0.45rem;border-radius:7px;font-size:0.82rem;font-weight:600;cursor:pointer;transition:background 0.2s;"
                    onmouseenter="this.style.background='rgba(29,78,216,0.14)'"
                    onmouseleave="this.style.background='rgba(29,78,216,0.07)'">
                    <i class="fas fa-plus"></i> Add Lesson
                </button>
               </div>`
            : '';

        return `
        <details class="module-item"${idx === 0 ? ' open' : ''}>
            <summary class="module-header">
                <div class="module-title">
                    <span class="module-number">${idx + 1}</span>
                    <span>${_esc(mod.title)}</span>
                </div>
                <span class="module-meta">${metaText}</span>
            </summary>
            <div class="module-content">
                ${lessonsHtml || '<p style="padding:0.75rem;color:var(--text-soft);font-size:0.9rem;">No lessons in this module yet.</p>'}
                ${addLessonBtn}
            </div>
        </details>`;
    }).join('');
}

function _showModalFeedbackCD(feedbackId, msg, type) {
    const el = document.getElementById(feedbackId);
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = type === 'success' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)';
    el.style.color  = type === 'success' ? '#059669' : '#dc2626';
    el.style.border = `1px solid ${type === 'success' ? '#059669' : '#dc2626'}`;
}

function openAddModuleModal() {
    document.getElementById('addModuleModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeAddModuleModal() {
    document.getElementById('addModuleModal').style.display = 'none';
    document.body.style.overflow = '';
    document.getElementById('addModuleFeedback').style.display = 'none';
    document.getElementById('addModuleForm').reset();
}

function openAddLessonModal(moduleId, moduleTitle) {
    _activeModuleId    = moduleId;
    _activeModuleTitle = moduleTitle;
    const label = document.getElementById('addLessonModuleLabel');
    if (label) label.textContent = `Adding to module: ${moduleTitle}`;
    document.getElementById('addLessonModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
    onLessonTypeChange();
}

function closeAddLessonModal() {
    document.getElementById('addLessonModal').style.display = 'none';
    document.body.style.overflow = '';
    document.getElementById('addLessonFeedback').style.display = 'none';
    document.getElementById('addLessonForm').reset();
    const lbl = document.getElementById('fileDropLabel');
    if (lbl) lbl.textContent = 'No file selected';
    _activeModuleId = null;
    onLessonTypeChange();
}

function onLessonTypeChange() {
    const type = document.getElementById('newLessonType')?.value || 'video';
    const videoGroup = document.getElementById('lessonVideoUrlGroup');
    const fileGroup  = document.getElementById('lessonFileGroup');
    if (type === 'video') {
        if (videoGroup) videoGroup.style.display = '';
        if (fileGroup)  fileGroup.style.display  = 'none';
    } else {
        if (videoGroup) videoGroup.style.display = 'none';
        if (fileGroup)  fileGroup.style.display  = '';
    }
}

function onFileSelected(input) {
    const lbl = document.getElementById('fileDropLabel');
    if (lbl && input.files && input.files[0]) {
        lbl.textContent = input.files[0].name;
        lbl.style.color = '#1D4ED8';
    }
}

function handleFileDrop(e) {
    e.preventDefault();
    const zone = document.getElementById('fileDropZone');
    if (zone) zone.style.background = 'rgba(29,78,216,0.05)';
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const input = document.getElementById('newLessonFile');
    if (input) {
        const dt = new DataTransfer();
        dt.items.add(file);
        input.files = dt.files;
        onFileSelected(input);
    }
}

async function _uploadFile(file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    if (!res.ok) throw new Error('File upload failed');
    const data = await res.json();
    return data.file_url;
}

async function _reloadCurriculum() {
    try {
        const res    = await window.API.courses.get(_courseId);
        const course = res.course;
        if (!course) return;
        const currEl = document.getElementById('curriculumContainer');
        if (currEl) currEl.innerHTML = _buildCurriculum(course.modules);
    } catch (e) {
        console.warn('Could not reload curriculum', e);
    }
}

document.addEventListener('DOMContentLoaded', function () {
    if (_canManageCourse) {
        const btn = document.getElementById('addModuleBtn');
        if (btn) btn.style.display = 'inline-flex';
    } else {
        const btn = document.getElementById('addModuleBtn');
        if (btn) btn.style.display = 'none';
    }

    document.getElementById('addModuleModal')?.addEventListener('click', function (e) {
        if (e.target === this) closeAddModuleModal();
    });

    document.getElementById('addLessonModal')?.addEventListener('click', function (e) {
        if (e.target === this) closeAddLessonModal();
    });

    document.getElementById('addModuleForm')?.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!_courseId) return;
        const btn   = document.getElementById('saveModuleBtn');
        const title = document.getElementById('newModuleTitle')?.value.trim();
        if (!title) { _showModalFeedbackCD('addModuleFeedback', 'Module title is required.', 'error'); return; }

        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }
        try {
            const res = await window.API.modules.create(_courseId, { title });
            _showModalFeedbackCD('addModuleFeedback', res.message || 'Module created!', 'success');
            setTimeout(() => { closeAddModuleModal(); _reloadCurriculum(); }, 1000);
        } catch (err) {
            _showModalFeedbackCD('addModuleFeedback', err.message || 'Failed to create module.', 'error');
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Module'; }
        }
    });

    document.getElementById('addLessonForm')?.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!_activeModuleId) return;
        const btn  = document.getElementById('saveLessonBtn');
        const type = document.getElementById('newLessonType')?.value || 'video';
        const title = document.getElementById('newLessonTitle')?.value.trim();
        if (!title) { _showModalFeedbackCD('addLessonFeedback', 'Lesson title is required.', 'error'); return; }

        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

        try {
            let fileUrl = '';
            if (type === 'video') {
                fileUrl = document.getElementById('newLessonVideo')?.value.trim() || '';
            } else {
                const fileInput = document.getElementById('newLessonFile');
                if (fileInput?.files?.[0]) {
                    if (btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading file...';
                    fileUrl = await _uploadFile(fileInput.files[0]);
                }
            }

            const data = {
                title,
                type,
                duration_minutes: parseInt(document.getElementById('newLessonDuration')?.value || 0),
                video_url:        fileUrl,
                content:          document.getElementById('newLessonContent')?.value.trim() || '',
            };

            const res = await window.API.lessons.create(_activeModuleId, data);
            _showModalFeedbackCD('addLessonFeedback', res.message || 'Lesson created!', 'success');
            setTimeout(() => { closeAddLessonModal(); _reloadCurriculum(); }, 1000);
        } catch (err) {
            _showModalFeedbackCD('addLessonFeedback', err.message || 'Failed to create lesson.', 'error');
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-plus-circle"></i> Save Lesson'; }
        }
    });
});

async function handleEnroll() {
    if (!_courseId) { _showAlert('Course not found.', 'danger'); return; }
    if (!_username) {
        _showAlert('Please login to enroll in this course.', 'danger');
        setTimeout(() => window.location.href = './login.html', 1500);
        return;
    }

    const btn = document.getElementById('enrollBtn');
    if (btn) btn.disabled = true;

    try {
        const res = await window.API.enroll(_courseId, _username);
        _showAlert(res.message || 'Enrolled successfully!', 'success');
        if (btn) {
            btn.innerHTML = '<i class="fas fa-check-circle"></i> Enrolled!';
            btn.style.background = 'var(--color-success,#10b981)';
        }
        _loadProgress();
    } catch (err) {
        const msg = err.message || 'Enrollment failed.';
        if (msg.includes('Already')) {
            _showAlert('You are already enrolled in this course.', 'success');
            if (btn) {
                btn.innerHTML = '<i class="fas fa-check-circle"></i> Already Enrolled';
                btn.style.background = 'var(--color-success,#10b981)';
            }
        } else {
            _showAlert(msg, 'danger');
            if (btn) btn.disabled = false;
        }
    }
}

async function _loadProgress() {
    if (!_username || !_courseId) return;
    try {
        const res = await window.API.progress.get(_username, _courseId);
        if (res.enrolled || res.progress?.enrolled) {
            const card    = document.getElementById('progressCard');
            const pct     = res.progress?.progress_percentage || 0;
            const pctEl   = document.getElementById('progressPercent');
            const fillEl  = document.getElementById('progressFill');
            const textEl  = document.getElementById('progressText');
            if (card)   card.style.display = '';
            if (pctEl)  pctEl.textContent  = pct + '%';
            if (fillEl) fillEl.style.width = pct + '%';
            if (textEl) textEl.textContent = pct + '% completed';

            const btn = document.getElementById('enrollBtn');
            if (btn && pct > 0) {
                btn.innerHTML = '<i class="fas fa-play-circle"></i> Continue Learning';
                btn.style.background = 'var(--color-success,#10b981)';
                btn.disabled = false;
            } else if (btn) {
                btn.innerHTML = '<i class="fas fa-check-circle"></i> Enrolled';
                btn.style.background = 'var(--color-success,#10b981)';
                btn.disabled = false;
            }
        }
    } catch (e) {
        console.warn('Could not load progress', e);
    }
}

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

    if (_userData) {
        const firstName = (_userData.full_name || _userData.name || _userData.username || 'User').split(' ')[0];
        const nameEl    = document.getElementById('sidebarUserName');
        const unameEl   = document.getElementById('sidebarUserUsername');
        const hdrEl     = document.getElementById('headerUserName');
        if (nameEl)  nameEl.textContent  = (_userData.full_name || _userData.name || 'User');
        if (unameEl) unameEl.textContent = '@' + (_userData.username || 'user');
        if (hdrEl)   hdrEl.textContent   = firstName;
    }

    document.getElementById('notificationBell')?.addEventListener('click', () => {
        window.location.href = './notifications.html';
    });

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('globalSearch')?.focus();
        }
    });

    const params = new URLSearchParams(window.location.search);
    _courseId = params.get('id') ? parseInt(params.get('id')) : null;

    if (!_courseId) {
        document.getElementById('curriculumContainer').innerHTML =
            '<p style="padding:1rem;color:var(--text-soft)">No course ID specified.</p>';
        return;
    }

    try {
        const res    = await window.API.courses.get(_courseId);
        const course = res.course;
        if (!course) return;

        document.title = `${course.title} — KODEX Studio`;

        const setText = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.textContent = val; };

        setText('courseTitle',       course.title);
        setText('courseDescription', course.description);

        const levelMap = { beginner: '🎯 Beginner Friendly', intermediate: '📈 Intermediate', advanced: '🚀 Advanced' };
        setText('courseLevelBadge', levelMap[course.level] || course.level || '🎯 Beginner Friendly');

        const totalLessons = (course.modules || []).reduce((s, m) => s + (m.lessons || []).length, 0);
        setText('courseLessonsBadge', `📚 ${totalLessons || (course.modules?.length ? 'Multiple' : 0)} Lessons`);

        if (course.duration_hours) {
            setText('courseDurationBadge', `⏱️ ${course.duration_hours} Hours Total`);
        }

        const rating = parseFloat(course.rating) || 0;
        const stars  = rating.toFixed(1);
        const stCount = course.students_count ? course.students_count.toLocaleString() : '0';
        setText('courseRatingStat',   `${stars} ⭐ rating`);
        setText('courseStudentsStat', `${stCount} students enrolled`);

        if (course.thumbnail_url) {
            const wrap = document.getElementById('courseThumbnailWrap');
            const img  = document.getElementById('courseThumbnailImg');
            if (wrap) wrap.style.display = '';
            if (img)  img.src = course.thumbnail_url;
        }

        setText('instructorName', course.instructor_name || 'Instructor');
        setText('instructorBio',  `${course.instructor_name || 'Instructor'} — course instructor on KODEX Studio.`);

        const currEl = document.getElementById('curriculumContainer');
        if (currEl) currEl.innerHTML = _buildCurriculum(course.modules);

    } catch (e) {
        console.warn('Course API offline — keeping static content.', e);
        document.getElementById('curriculumContainer').innerHTML =
            '<p style="padding:1rem;color:var(--text-soft)">Could not load curriculum. Please check your connection.</p>';
    }

    await _loadProgress();
});

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('smartcode_user');
        sessionStorage.removeItem('smartcode_user');
        window.location.href = './login.html';
    }
}

function openLessonViewer(url, title, type) {
    let existing = document.getElementById('lessonViewerOverlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'lessonViewerOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:99999;display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.onclick = function(e) { if (e.target === overlay) closeLessonViewer(); };

    let contentHtml = '';

    if (type === 'video') {
        let embedUrl = url;
        const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/);
        if (ytMatch) {
            embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`;
            contentHtml = `<iframe src="${embedUrl}" style="width:100%;height:100%;border:none;" allowfullscreen allow="autoplay"></iframe>`;
        } else {
            contentHtml = `<video src="${url}" controls autoplay style="width:100%;height:100%;background:#000;"></video>`;
        }
    } else if (/\.pdf$/i.test(url)) {
        contentHtml = `<iframe src="${url}" style="width:100%;height:100%;border:none;background:#fff;"></iframe>`;
    } else if (/\.(png|jpg|jpeg|gif)$/i.test(url)) {
        contentHtml = `<img src="${url}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;">`;
    }

    overlay.innerHTML = `
        <div style="position:relative;width:min(900px,95vw);height:min(560px,80vh);background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(15,23,42,0.22);display:flex;flex-direction:column;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem 1rem;background:linear-gradient(125deg,#1E3A8A,#1D4ED8,#0284C7);flex-shrink:0;">
                <span style="color:#fff;font-weight:600;font-size:0.95rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_esc(title)}</span>
                <div style="display:flex;gap:0.5rem;flex-shrink:0;">
                    <a href="${url}" download style="background:rgba(16,185,129,0.2);color:#10b981;border:none;padding:0.35rem 0.8rem;border-radius:8px;font-size:0.8rem;font-weight:600;cursor:pointer;text-decoration:none;">⬇ Download</a>
                    <button onclick="closeLessonViewer()" style="background:rgba(239,68,68,0.2);color:#ef4444;border:none;padding:0.35rem 0.8rem;border-radius:8px;font-size:0.8rem;font-weight:600;cursor:pointer;">✕ Close</button>
                </div>
            </div>
            <div style="flex:1;overflow:hidden;display:flex;align-items:center;justify-content:center;">
                ${contentHtml}
            </div>
        </div>`;

    document.body.appendChild(overlay);
}

function closeLessonViewer() {
    const el = document.getElementById('lessonViewerOverlay');
    if (el) el.remove();
}
