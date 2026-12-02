import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    query,
    where,
    getDocs,
    doc,
    updateDoc,
    increment,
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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    // Đăng nhập thành công -> chuyển thẳng vào body.html
    const REDIRECT_URL = 'index.html';

    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const loginError = document.getElementById('loginError');
    const loginForm = document.getElementById('loginForm');
    const signInBtn = loginForm.querySelector('.btn-signin');

    togglePasswordBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        togglePasswordBtn.textContent = isPassword ? 'Ẩn' : 'Hiện';
    });

    const clearError = () => {
        loginError.textContent = '';
        loginError.classList.remove('visible');
        usernameInput.classList.remove('input-error');
        passwordInput.classList.remove('input-error');
    };
    usernameInput.addEventListener('input', clearError);
    passwordInput.addEventListener('input', clearError);

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const enteredUser = usernameInput.value.trim();
        const enteredPass = passwordInput.value;

        signInBtn.disabled = true;
        signInBtn.textContent = 'Đang xác thực...';

        try {
            const usersRef = collection(db, 'users');
            const q = query(
                usersRef,
                where('username', '==', enteredUser),
                where('password', '==', enteredPass)
            );
            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                const userDoc = querySnapshot.docs[0];
                const userData = userDoc.data();

                await updateDoc(doc(db, 'users', userDoc.id), {
                    loginCount: increment(1),
                    lastLoginAt: serverTimestamp()
                });

                localStorage.setItem('hcmue_current_user', JSON.stringify({
                    id: userDoc.id,
                    fullname: userData.fullname,
                    grade: userData.grade,
                    username: userData.username,
                    school: userData.school,
                    loginCount: (userData.loginCount || 0) + 1,
                    completedCount: userData.completedCount || 0
                }));

                window.location.href = REDIRECT_URL;
            } else {
                loginError.textContent = 'Tài khoản, mật khẩu sai hoặc không tồn tại';
                loginError.classList.add('visible');
                usernameInput.classList.add('input-error');
                passwordInput.classList.add('input-error');
            }
        } catch (error) {
            console.error(error);
            loginError.textContent = 'Không thể kết nối máy chủ, vui lòng thử lại';
            loginError.classList.add('visible');
        } finally {
            signInBtn.disabled = false;
            signInBtn.textContent = 'Sign in';
        }
    });
});