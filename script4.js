import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    query,
    where,
    getDocs,
    doc,
    updateDoc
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
    const forgotForm = document.getElementById('forgotForm');
    const resetEmailInput = document.getElementById('resetEmail');
    const sendResetOtpBtn = document.getElementById('sendResetOtpBtn');
    const resetStep2 = document.getElementById('resetStep2');
    const resetOtpInput = document.getElementById('resetOtp');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const resetMessage = document.getElementById('resetMessage');
    const confirmResetBtn = document.getElementById('confirmResetBtn');

    let resetOtpCode = '';
    let targetUserDocId = '';
    let targetUsername = '';
    let resetCooldownTimer = null;

    function showMsg(text, isSuccess = false) {
        resetMessage.textContent = text;
        resetMessage.style.color = isSuccess ? '#004A8F' : '#CE1126';
        resetMessage.classList.add('visible');
    }

    function startResetCooldown(seconds = 60) {
        clearInterval(resetCooldownTimer);
        let remaining = seconds;
        sendResetOtpBtn.disabled = true;
        sendResetOtpBtn.textContent = `Gửi lại (${remaining}s)`;

        resetCooldownTimer = setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
                clearInterval(resetCooldownTimer);
                sendResetOtpBtn.disabled = false;
                sendResetOtpBtn.textContent = 'Gửi lại';
            } else {
                sendResetOtpBtn.textContent = `Gửi lại (${remaining}s)`;
            }
        }, 1000);
    }

    resetOtpInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    });

    // Bước 1: Kiểm tra Email tồn tại trên Firestore & Gửi mã OTP + Đếm ngược 60s
    sendResetOtpBtn.addEventListener('click', async () => {
        const email = resetEmailInput.value.trim();
        if (!email || !email.includes('@')) {
            showMsg('Vui lòng nhập đúng định dạng Email.');
            return;
        }

        sendResetOtpBtn.disabled = true;
        sendResetOtpBtn.textContent = 'Đang tìm...';
        resetMessage.classList.remove('visible');

        try {
            const usersRef = collection(db, 'users');
            const q = query(usersRef, where('email', '==', email));
            const snap = await getDocs(q);

            if (snap.empty) {
                showMsg('Email này chưa được đăng ký tài khoản nào.');
                sendResetOtpBtn.disabled = false;
                sendResetOtpBtn.textContent = 'Gửi mã';
                return;
            }

            const matchedDoc = snap.docs[0];
            targetUserDocId = matchedDoc.id;
            targetUsername = matchedDoc.data().username;

            resetOtpCode = Math.floor(100000 + Math.random() * 900000).toString();
            sendResetOtpBtn.textContent = 'Đang gửi...';

            await emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, {
                to_email: email,
                otp_code: resetOtpCode
            });

            resetStep2.classList.remove('hidden');
            confirmResetBtn.classList.remove('hidden');
            showMsg(`Đã gửi mã OTP tới ${email} (Tài khoản: ${targetUsername}).`, true);
            startResetCooldown(60);
        } catch (err) {
            console.error(err);
            showMsg('Lỗi gửi mã OTP. Vui lòng thử lại sau.');
            resetOtpCode = '';
            sendResetOtpBtn.disabled = false;
            sendResetOtpBtn.textContent = 'Gửi lại';
        }
    });

    // Bước 2: Xác nhận OTP & Cập nhật mật khẩu mới lên Firestore
    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const enteredOtp = resetOtpInput.value.trim();
        const newPass = newPasswordInput.value;
        const confirmPass = confirmPasswordInput.value;

        if (!resetOtpCode || enteredOtp !== resetOtpCode) {
            showMsg('Mã OTP không chính xác.');
            return;
        }
        if (newPass.length < 4) {
            showMsg('Mật khẩu mới phải có ít nhất 4 ký tự.');
            return;
        }
        if (newPass !== confirmPass) {
            showMsg('Mật khẩu xác nhận không khớp.');
            return;
        }

        confirmResetBtn.disabled = true;
        confirmResetBtn.textContent = 'Đang lưu...';

        try {
            await updateDoc(doc(db, 'users', targetUserDocId), {
                password: newPass
            });

            clearInterval(resetCooldownTimer);
            alert('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.');
            window.location.href = SIGNIN_PAGE_URL;
        } catch (err) {
            console.error(err);
            showMsg('Không thể cập nhật mật khẩu, vui lòng thử lại.');
        } finally {
            confirmResetBtn.disabled = false;
            confirmResetBtn.textContent = 'Đổi mật khẩu';
        }
    });
});