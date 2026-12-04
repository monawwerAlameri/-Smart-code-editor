document.getElementById('forgotPasswordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = document.getElementById('submitBtn');
            btn.innerHTML = '<span class="spinner"></span> Sending...';
            btn.disabled = true;

            setTimeout(() => {
                btn.innerHTML = 'Send Reset Link';
                btn.disabled = false;
                document.getElementById('infoMessage').style.display = 'block';
            }, 1500);
        });