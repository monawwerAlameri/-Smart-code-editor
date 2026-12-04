fetch('../components/footer.html').then(r => r.text()).then(d => document.getElementById('footerContainer').innerHTML = d);

const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

const navbarToggle = document.getElementById('navbarToggle');
const navbarMenu   = document.getElementById('navbarMenu');

if (navbarToggle && navbarMenu) {
    navbarToggle.addEventListener('click', () => {
        navbarMenu.classList.toggle('active');
        document.body.style.overflow = navbarMenu.classList.contains('active') ? 'hidden' : '';
        const spans = navbarToggle.querySelectorAll('span');
        if (navbarMenu.classList.contains('active')) {
            spans[0].style.transform = 'rotate(45deg) translate(5px, 6px)';
            spans[1].style.opacity   = '0';
            spans[2].style.transform = 'rotate(-45deg) translate(5px, -6px)';
        } else {
            spans.forEach(s => { s.style.transform = 'none'; s.style.opacity = '1'; });
        }
    });

    navbarMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navbarMenu.classList.remove('active');
            document.body.style.overflow = '';
            navbarToggle.querySelectorAll('span').forEach(s => { s.style.transform = 'none'; s.style.opacity = '1'; });
        });
    });
}

function _showFeedback(message, type) {
    const el = document.getElementById('contactFeedback');
    if (!el) return;
    el.textContent = message;
    el.style.display = 'block';
    el.style.background = type === 'success'
        ? 'rgba(16,185,129,0.15)'
        : 'rgba(239,68,68,0.15)';
    el.style.color  = type === 'success' ? '#059669' : '#dc2626';
    el.style.border = `1px solid ${type === 'success' ? '#059669' : '#dc2626'}`;
}

document.getElementById('contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name    = document.getElementById('contactName')?.value.trim();
    const email   = document.getElementById('contactEmail')?.value.trim();
    const subject = document.getElementById('contactSubject')?.value.trim();
    const message = document.getElementById('contactMessage')?.value.trim();
    const btn     = document.getElementById('contactSubmitBtn');

    if (!name || !email || !message) {
        _showFeedback('Please fill in all required fields.', 'error');
        return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

    try {
        const res = await window.API.contact.send({ name, email, subject, message });
        _showFeedback(res.message || 'Your message has been sent successfully!', 'success');
        e.target.reset();
    } catch (err) {
        _showFeedback(err.message || 'Failed to send message. Please try again.', 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Send Message'; }
    }
});
