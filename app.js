// ==================== GLOBAL STATE ====================
const APP = {
    users: JSON.parse(localStorage.getItem('bilinova_users') || '[]'),
    currentUser: JSON.parse(localStorage.getItem('bilinova_current') || 'null'),
    pendingRegistration: null,
    verificationCode: null,
    resendCooldown: 0
};

// ==================== PARTICLES BACKGROUND ====================
function initParticles() {
    const canvas = document.getElementById('particles');
    const ctx = canvas.getContext('2d');
    let particles = [];

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.opacity = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
                this.reset();
            }
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(102, 126, 234, ${this.opacity})`;
            ctx.fill();
        }
    }

    for (let i = 0; i < 80; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });

        // Draw connections
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(102, 126, 234, ${0.1 * (1 - dist / 120)})`;
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// ==================== NAVBAR ====================
function initNavbar() {
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    });

    // Active link tracking
    const sections = document.querySelectorAll('section[id]');
    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY + 100;
        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');
            const link = document.querySelector(`.nav-link[href="#${id}"]`);
            if (link) {
                link.classList.toggle('active', scrollY >= top && scrollY < top + height);
            }
        });
    });

    // Check if user is logged in
    if (APP.currentUser) {
        showLoggedInState();
    }
}

function toggleMenu() {
    document.getElementById('navLinks').classList.toggle('active');
    document.getElementById('hamburger').classList.toggle('active');
}

function showLoggedInState() {
    const navButtons = document.querySelector('.nav-buttons');
    if (navButtons) {
        navButtons.innerHTML = `
            <span style="color: var(--text-muted); margin-right: 10px;">
                <i class="fas fa-user-circle"></i> ${APP.currentUser.name}
            </span>
            <button class="btn btn-ghost" onclick="logout()">Çıxış</button>
        `;
    }
}

// ==================== COUNTER ANIMATION ====================
function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = parseInt(entry.target.dataset.count);
                animateCounter(entry.target, target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(counter => observer.observe(counter));
}

function animateCounter(element, target) {
    let current = 0;
    const increment = target / 60;
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target.toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 30);
}

// ==================== MODAL SYSTEM ====================
function openModal(type = 'login') {
    const modal = document.getElementById('authModal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Reset to auth step
    showStep('step-auth');
    switchTab(type);
}

function closeModal() {
    const modal = document.getElementById('authModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';

    // Reset forms
    document.getElementById('loginForm').reset();
    document.getElementById('registerForm').reset();
    resetCodeInputs();
}

function showStep(stepId) {
    document.querySelectorAll('.modal-step').forEach(s => s.classList.remove('active'));
    document.getElementById(stepId).classList.add('active');
}

function switchTab(type) {
    // Tabs
    document.getElementById('tab-login').classList.toggle('active', type === 'login');
    document.getElementById('tab-register').classList.toggle('active', type === 'register');

    // Forms
    document.getElementById('loginForm').classList.toggle('active', type === 'login');
    document.getElementById('registerForm').classList.toggle('active', type === 'register');
}

// ==================== AUTHENTICATION ====================

// --- LOGIN ---
function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    const user = APP.users.find(u => u.email === email && u.password === password);

    if (!user) {
        showToast('Email və ya şifrə yanlışdır!', 'error');
        return;
    }

    if (!user.verified) {
        showToast('Email təsdiqlənməyib. Yenidən qeydiyyatdan keçin.', 'error');
        return;
    }

    // Login success
    APP.currentUser = user;
    localStorage.setItem('bilinova_current', JSON.stringify(user));
    showToast(`Xoş gəldiniz, ${user.name}!`, 'success');
    closeModal();
    showLoggedInState();
}

// --- REGISTER ---
function handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const passwordConfirm = document.getElementById('regPasswordConfirm').value;

    // Validations
    if (name.length < 2) {
        showToast('Ad minimum 2 simvol olmalıdır', 'error');
        return;
    }

    if (password.length < 6) {
        showToast('Şifrə minimum 6 simvol olmalıdır', 'error');
        return;
    }

    if (password !== passwordConfirm) {
        showToast('Şifrələr uyğun gəlmir!', 'error');
        return;
    }

    // Check if email exists
    const existingUser = APP.users.find(u => u.email === email);
    if (existingUser && existingUser.verified) {
        showToast('Bu email artıq qeydiyyatdan keçib!', 'error');
        return;
    }

    // Remove unverified duplicate
    APP.users = APP.users.filter(u => u.email !== email);

    // Generate 6 digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    APP.pendingRegistration = { name, email, password };
    APP.verificationCode = code;

    // Send code via email (using EmailJS or Netlify Function)
    sendVerificationEmail(email, name, code);
}

// --- SEND EMAIL ---
async function sendVerificationEmail(email, name, code) {
    const btn = document.getElementById('registerBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Göndərilir...';

    try {
        // Option 1: EmailJS (free, easy setup)
        // You need to sign up at emailjs.com and get your IDs
        
        const response = await fetch('https://api.emailjs.com/api/v1.6/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                service_id: 'service_biliknova',      // EmailJS-dən al
                template_id: 'template_biliknova',    // EmailJS-dən al
                user_id: '-X8-J14SiD4-l1Sce',          // EmailJS-dən al
                template_params: {
                    to_email: email,
                    to_name: name,
                    verification_code: code,
                    from_name: 'BilikNova'
                }
            })
        });

        if (response.ok) {
            showToast('Təsdiq kodu emailinizə göndərildi!', 'success');
            document.getElementById('sentEmailText').textContent = email;
            showStep('step-verify');
            startResendTimer();
            setupCodeInputs();
        } else {
            throw new Error('Email göndərilə bilmədi');
        }
    } catch (error) {
        console.error('Email error:', error);
        
        // FALLBACK: Kodu birbaşa göstər (development üçün)
        // Production-da bunu silmək lazımdır
        showToast(`DEV MODE - Təsdiq kodunuz: ${code}`, 'info');
        document.getElementById('sentEmailText').textContent = email;
        showStep('step-verify');
        startResendTimer();
        setupCodeInputs();
    }

    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-user-plus"></i> Qeydiyyatdan keç';
}

// ==================== CODE VERIFICATION ====================
function setupCodeInputs() {
    const inputs = document.querySelectorAll('.code-input');

    inputs.forEach((input, index) => {
        input.value = '';
        input.classList.remove('filled', 'error', 'success');

        input.addEventListener('input', (e) => {
            const value = e.target.value;

            // Only allow numbers
            e.target.value = value.replace(/[^0-9]/g, '');

            if (e.target.value) {
                e.target.classList.add('filled');
                // Move to next input
                if (index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
            } else {
                e.target.classList.remove('filled');
            }

            // Auto-verify when all filled
            const code = Array.from(inputs).map(i => i.value).join('');
            if (code.length === 6) {
                setTimeout(() => verifyCode(), 300);
            }
        });

        input.addEventListener('keydown', (e) => {
            // Backspace - go to previous
            if (e.key === 'Backspace' && !input.value && index > 0) {
                inputs[index - 1].focus();
                inputs[index - 1].value = '';
                inputs[index - 1].classList.remove('filled');
            }
        });

        // Handle paste
        input.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
            pasted.split('').forEach((char, i) => {
                if (inputs[i]) {
                    inputs[i].value = char;
                    inputs[i].classList.add('filled');
                }
            });
            if (pasted.length === 6) {
                setTimeout(() => verifyCode(), 300);
            }
        });
    });

    // Focus first input
    setTimeout(() => inputs[0]?.focus(), 300);
}

function verifyCode() {
    const inputs = document.querySelectorAll('.code-input');
    const enteredCode = Array.from(inputs).map(i => i.value).join('');

    if (enteredCode.length !== 6) {
        showToast('6 rəqəmli kodu daxil edin', 'error');
        return;
    }

    const verifyBtn = document.getElementById('verifyBtn');
    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<span class="spinner"></span> Yoxlanılır...';

    setTimeout(() => {
        if (enteredCode === APP.verificationCode) {
            // SUCCESS
            inputs.forEach(i => {
                i.classList.remove('filled');
                i.classList.add('success');
            });

            document.getElementById('verifyError').style.display = 'none';

            // Save user
            const newUser = {
                id: Date.now(),
                ...APP.pendingRegistration,
                verified: true,
                createdAt: new Date().toISOString(),
                xp: 0,
                level: 1
            };

            APP.users.push(newUser);
            localStorage.setItem('bilinova_users', JSON.stringify(APP.users));

            APP.currentUser = newUser;
            localStorage.setItem('bilinova_current', JSON.stringify(newUser));

            showToast('Hesab uğurla yaradıldı!', 'success');

            setTimeout(() => {
                showStep('step-success');
            }, 800);

        } else {
            // WRONG CODE
            inputs.forEach(i => {
                i.classList.remove('filled');
                i.classList.add('error');
            });

            document.getElementById('verifyError').style.display = 'flex';
            showToast('Kod yanlışdır!', 'error');

            // Clear after shake
            setTimeout(() => {
                inputs.forEach(i => {
                    i.value = '';
                    i.classList.remove('error');
                });
                inputs[0].focus();
            }, 1000);
        }

        verifyBtn.disabled = false;
        verifyBtn.innerHTML = '<i class="fas fa-check"></i> Təsdiqlə';
    }, 1000);
}

function resetCodeInputs() {
    document.querySelectorAll('.code-input').forEach(i => {
        i.value = '';
        i.classList.remove('filled', 'error', 'success');
    });
    document.getElementById('verifyError').style.display = 'none';
}

// ==================== RESEND TIMER ====================
function startResendTimer() {
    APP.resendCooldown = 60;
    const resendBtn = document.getElementById('resendBtn');
    const timer = document.getElementById('resendTimer');

    resendBtn.disabled = true;

    const interval = setInterval(() => {
        APP.resendCooldown--;
        timer.textContent = `(${APP.resendCooldown}s)`;

        if (APP.resendCooldown <= 0) {
            clearInterval(interval);
            resendBtn.disabled = false;
            timer.textContent = '';
        }
    }, 1000);
}

function resendCode() {
    if (APP.resendCooldown > 0) return;

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    APP.verificationCode = code;
    resetCodeInputs();

    sendVerificationEmail(
        APP.pendingRegistration.email,
        APP.pendingRegistration.name,
        code
    );
}

// ==================== UTILITIES ====================
function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const icon = btn.querySelector('i');
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };

    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas ${icons[type]}"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 4000);
}

function goToDashboard() {
    closeModal();
    showLoggedInState();
    showToast(`Xoş gəldiniz, ${APP.currentUser.name}! 🚀`, 'success');
    // Əgər dashboard.html varsa:
    // window.location.href = 'dashboard.html';
}

function logout() {
    APP.currentUser = null;
    localStorage.removeItem('bilinova_current');
    showToast('Hesabdan çıxış edildi', 'info');

    const navButtons = document.querySelector('.nav-buttons');
    navButtons.innerHTML = `
        <button class="btn btn-ghost" onclick="openModal('login')">Daxil ol</button>
        <button class="btn btn-primary" onclick="openModal('register')">Qeydiyyat</button>
    `;
}

// Close modal on overlay click
document.getElementById('authModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
});

// Close modal on Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// ==================== INITIALIZE ====================
document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    initNavbar();
    initCounters();
});