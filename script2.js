import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    query,
    where,
    getDocs,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCaEu3OjGYnLsrhTWdhI0ilnPd4fzVcyOc",
    authDomain: "web-hoc-tap-881ab.firebaseapp.com",
    projectId: "web-hoc-tap-881ab",
    storageBucket: "web-hoc-tap-881ab.firebasestorage.app",
    messagingSenderId: "390222790075",
    appId: "1:390222790075:web:64a4823cfc1b8b748fd89e",
    measurementId: "G-JGFMZQSQRM"
};

const EMAILJS_CONFIG = {
    publicKey: "Xa1c3t6LE4RCpAV9R",
    serviceId: "service_4ulgvux",
    templateId: "template_fhjmsya"
};

const SIGNIN_PAGE_URL = 'signin.html';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
emailjs.init(EMAILJS_CONFIG.publicKey);

document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signupForm');
    const regPassword = document.getElementById('regPassword');
    const toggleRegPassword = document.getElementById('toggleRegPassword');
    const birthdayInput = document.getElementById('birthday');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const otpGroup = document.getElementById('otpGroup');
    const otpInput = document.getElementById('otpCode');
    const sendOtpBtn = document.getElementById('sendOtpBtn');
    const signupMessage = document.getElementById('signupMessage');
    const submitSignupBtn = document.getElementById('submitSignupBtn');

    let generatedOtp = '';
    let otpCooldownTimer = null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function showMessage(msg, isSuccess = false) {
        signupMessage.textContent = msg;
        signupMessage.style.color = isSuccess ? '#004A8F' : '#CE1126';
        signupMessage.classList.add('visible');
    }

    function hideOtpSection() {
        generatedOtp = '';
        otpInput.value = '';
        otpGroup.classList.add('hidden');
        clearInterval(otpCooldownTimer);
        sendOtpBtn.disabled = false;
        sendOtpBtn.textContent = 'Gửi mã OTP';
    }

    function startOtpCooldown(seconds = 60) {
        clearInterval(otpCooldownTimer);
        let remaining = seconds;
        sendOtpBtn.disabled = true;
        sendOtpBtn.textContent = `Gửi lại (${remaining}s)`;

        otpCooldownTimer = setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
                clearInterval(otpCooldownTimer);
                sendOtpBtn.disabled = false;
                sendOtpBtn.textContent = 'Gửi lại mã';
            } else {
                sendOtpBtn.textContent = `Gửi lại (${remaining}s)`;
            }
        }, 1000);
    }

    // Ẩn / Hiện mật khẩu
    toggleRegPassword.addEventListener('click', () => {
        const isPassword = regPassword.type === 'password';
        regPassword.type = isPassword ? 'text' : 'password';
        toggleRegPassword.textContent = isPassword ? 'Ẩn' : 'Hiện';
    });

    // Birthday: tự động chèn dấu / ngay khi đủ 2 số ngày và 2 số tháng
    birthdayInput.addEventListener('input', (e) => {
        const isDeleting = e.inputType && e.inputType.startsWith('delete');
        let digits = e.target.value.replace(/\D/g, '').slice(0, 8);

        if (digits.length > 4) {
            e.target.value = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
        } else if (digits.length === 4) {
            e.target.value = isDeleting
                ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}`
                : `${digits.slice(0, 2)}/${digits.slice(2, 4)}/`;
        } else if (digits.length > 2) {
            e.target.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        } else if (digits.length === 2) {
            e.target.value = isDeleting ? digits : `${digits}/`;
        } else {
            e.target.value = digits;
        }
    });

    // Phone chỉ nhận tối đa 10 chữ số
    phoneInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });

    // Hiện ô OTP khi nhập đúng định dạng Email
    emailInput.addEventListener('input', (e) => {
        const emailVal = e.target.value.trim();
        if (emailRegex.test(emailVal)) {
            otpGroup.classList.remove('hidden');
        } else {
            hideOtpSection();
        }
    });

    otpInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    });

    // Bấm nút "Gửi mã OTP" -> Sinh mã ngẫu nhiên mới + Đếm ngược 60s chống spam
    sendOtpBtn.addEventListener('click', async () => {
        const email = emailInput.value.trim();
        if (!emailRegex.test(email)) {
            showMessage('Vui lòng nhập đúng định dạng Email trước khi gửi mã OTP.');
            emailInput.focus();
            return;
        }

        generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
        sendOtpBtn.disabled = true;
        sendOtpBtn.textContent = 'Đang gửi...';

        try {
            await emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, {
                to_email: email,
                otp_code: generatedOtp
            });
            showMessage('Đã gửi mã OTP 6 số về Email của bạn! (Vui lòng chờ 60s nếu muốn gửi lại)', true);
            startOtpCooldown(60);
        } catch (error) {
            console.error(error);
            showMessage('Gửi OTP thất bại. Kiểm tra lại Email hoặc cấu hình EmailJS.');
            generatedOtp = '';
            sendOtpBtn.disabled = false;
            sendOtpBtn.textContent = 'Gửi lại mã';
        }
    });

    // Nhập đủ dữ liệu -> Bấm Sign up -> Lưu Firestore -> Hiện alert -> Bấm OK -> Về signin.html
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        signupMessage.classList.remove('visible');

        const fullnameEl = document.getElementById('fullname');
        const gradeEl = document.getElementById('grade');
        const usernameEl = document.getElementById('regUsername');
        const schoolEl = document.getElementById('school');

        const fullname = fullnameEl.value.trim();
        const grade = gradeEl.value;
        const username = usernameEl.value.trim();
        const password = regPassword.value;
        const birthday = birthdayInput.value.trim();
        const school = schoolEl.value;
        const phone = phoneInput.value.trim();
        const email = emailInput.value.trim();
        const otp = otpInput.value.trim();

        if (!fullname) {
            showMessage('Vui lòng nhập họ và tên (Full name).');
            fullnameEl.focus();
            return;
        }
        if (!grade) {
            showMessage('Vui lòng chọn khối lớp (Grade).');
            gradeEl.focus();
            return;
        }
        if (!username) {
            showMessage('Vui lòng nhập tên đăng nhập (username).');
            usernameEl.focus();
            return;
        }
        if (!password || password.length < 4) {
            showMessage('Vui lòng nhập mật khẩu (ít nhất 4 ký tự).');
            regPassword.focus();
            return;
        }
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(birthday)) {
            showMessage('Vui lòng nhập đủ ngày sinh theo định dạng DD/MM/YYYY.');
            birthdayInput.focus();
            return;
        }
        if (!school) {
            showMessage('Vui lòng chọn trường học (School).');
            schoolEl.focus();
            return;
        }
        if (phone.length !== 10) {
            showMessage('Vui lòng nhập đủ 10 chữ số điện thoại.');
            phoneInput.focus();
            return;
        }
        if (!emailRegex.test(email)) {
            showMessage('Vui lòng nhập đúng địa chỉ Email.');
            emailInput.focus();
            return;
        }
        if (!generatedOtp) {
            showMessage('Bạn chưa bấm "Gửi mã OTP" về Email.');
            sendOtpBtn.focus();
            return;
        }
        if (otp.length !== 6 || otp !== generatedOtp) {
            showMessage('Mã OTP chưa đúng hoặc chưa nhập đủ 6 số.');
            otpInput.focus();
            return;
        }

        submitSignupBtn.disabled = true;
        submitSignupBtn.textContent = 'Đang đăng ký...';

        try {
            const usersRef = collection(db, 'users');

            const userQuery = query(usersRef, where('username', '==', username));
            const userSnap = await getDocs(userQuery);
            if (!userSnap.empty) {
                showMessage('Tên đăng nhập này đã tồn tại, vui lòng chọn tên khác.');
                usernameEl.focus();
                return;
            }

            const phoneQuery = query(usersRef, where('phone', '==', phone));
            const phoneSnap = await getDocs(phoneQuery);
            if (!phoneSnap.empty) {
                showMessage('Số điện thoại này đã được đăng ký cho một tài khoản khác.');
                phoneInput.focus();
                return;
            }

            await addDoc(usersRef, {
                fullname,
                grade,
                username,
                password,
                birthday,
                school,
                email,
                phone,
                loginCount: 0,
                completedCount: 0,
                createdAt: serverTimestamp()
            });

            alert('Đăng kí thành công tài khoản');
            signupForm.reset();
            hideOtpSection();
            window.location.href = SIGNIN_PAGE_URL;
        } catch (err) {
            console.error(err);
            showMessage('Lỗi kết nối cơ sở dữ liệu. Vui lòng thử lại.');
        } finally {
            submitSignupBtn.disabled = false;
            submitSignupBtn.textContent = 'Sign up';
        }
    });
});