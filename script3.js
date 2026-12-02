import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    doc,
    getDoc,
    updateDoc,
    increment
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

const SIGNIN_PAGE_URL = 'signin.html';

document.addEventListener('DOMContentLoaded', async () => {
    const guestControls = document.getElementById('guestControls');
    const loggedInControls = document.getElementById('loggedInControls');

    const displayUserName = document.getElementById('displayUserName');
    const userRankBadge = document.getElementById('userRankBadge');
    const xpBarFill = document.getElementById('xpBarFill');
    const userXpText = document.getElementById('userXpText');
    const logoutBtn = document.getElementById('logoutBtn');

    // Avatar & Modal
    const avatarTrigger = document.getElementById('avatarTrigger');
    const avatarImage = document.getElementById('avatarImage');
    const defaultAvatarSvg = document.getElementById('defaultAvatarSvg');
    const avatarModal = document.getElementById('avatarModal');
    const modalAvatarImg = document.getElementById('modalAvatarImg');
    const modalDefaultSvg = document.getElementById('modalDefaultSvg');
    const modalUserInfo = document.getElementById('modalUserInfo');
    const modalRankDetail = document.getElementById('modalRankDetail');
    const avatarFileInput = document.getElementById('avatarFileInput');
    const chooseAvatarBtn = document.getElementById('chooseAvatarBtn');
    const resetAvatarBtn = document.getElementById('resetAvatarBtn');
    const closeAvatarModalBtn = document.getElementById('closeAvatarModalBtn');

    // Search & Resource Panel
    const quickSearchInput = document.getElementById('quickSearchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const categoryButtons = document.querySelectorAll('.cat-card');
    const resourcePanel = document.getElementById('resourcePanel');
    const panelTitle = document.getElementById('panelTitle');
    const panelSubtext = document.getElementById('panelSubtext');
    const panelContent = document.getElementById('panelContent');
    const closePanelBtn = document.getElementById('closePanelBtn');
    const examListBox = document.getElementById('examListBox');
    const examSubjectTitle = document.getElementById('examSubjectTitle');
    const examItemsContainer = document.getElementById('examItemsContainer');
    const backToSubjectsBtn = document.getElementById('backToSubjectsBtn');

    // 1. Kiểm tra trạng thái đăng nhập (cho phép xem sảnh tự do)
    const rawUser = localStorage.getItem('hcmue_current_user');
    let isLoggedIn = false;
    let currentUser = { id: '', fullname: 'Học sinh', username: 'guest', grade: '', completedCount: 0 };

    if (rawUser) {
        try {
            const parsed = JSON.parse(rawUser);
            if (parsed && (parsed.username || parsed.fullname)) {
                currentUser = { ...currentUser, ...parsed };
                isLoggedIn = true;
            }
        } catch {
            currentUser.fullname = rawUser;
            isLoggedIn = true;
        }
    }

    // Chỉ tính XP từ việc học/mở tài liệu (20 XP mỗi tài liệu), không cộng khi đăng nhập
    function updateRankUI(completedCount = 0) {
        const totalXp = completedCount * 20;
        let rankName = 'Tân thủ';
        let nextTarget = 100;
        let isPro = false;

        if (totalXp >= 600) {
            rankName = 'Học sinh giỏi';
            nextTarget = 1000;
            isPro = true;
        } else if (totalXp >= 300) {
            rankName = 'Học sinh khá';
            nextTarget = 600;
            isPro = true;
        } else if (totalXp >= 100) {
            rankName = 'Học sinh tích cực';
            nextTarget = 300;
        }

        const percent = Math.min(100, Math.round((totalXp / nextTarget) * 100));
        userRankBadge.textContent = rankName;
        userRankBadge.classList.toggle('rank-pro', isPro);
        xpBarFill.style.width = `${percent}%`;
        userXpText.textContent = `${totalXp} XP`;
        modalRankDetail.textContent = `Cấp bậc: ${rankName} (${totalXp} XP) • Đã mở ${completedCount} tài liệu`;
    }

    if (isLoggedIn) {
        guestControls.classList.add('hidden');
        loggedInControls.classList.remove('hidden');

        const shownName = currentUser.fullname || currentUser.username || 'Học sinh';
        displayUserName.textContent = shownName;
        modalUserInfo.textContent = currentUser.grade ? `${shownName} • Khối ${currentUser.grade}` : shownName;

        if (currentUser.id) {
            try {
                const snap = await getDoc(doc(db, 'users', currentUser.id));
                if (snap.exists()) {
                    const freshData = snap.data();
                    currentUser.completedCount = freshData.completedCount || 0;
                    localStorage.setItem('hcmue_current_user', JSON.stringify(currentUser));
                }
            } catch (err) {
                console.error('Không đồng bộ được XP từ Firestore:', err);
            }
        }
        updateRankUI(currentUser.completedCount || 0);

        // Avatar
        const avatarStorageKey = `hcmue_avatar_${currentUser.username || shownName}`;
        function renderAvatar(dataUrl) {
            if (dataUrl) {
                avatarImage.src = dataUrl;
                avatarImage.classList.remove('hidden');
                defaultAvatarSvg.classList.add('hidden');
                modalAvatarImg.src = dataUrl;
                modalAvatarImg.classList.remove('hidden');
                modalDefaultSvg.classList.add('hidden');
            } else {
                avatarImage.removeAttribute('src');
                avatarImage.classList.add('hidden');
                defaultAvatarSvg.classList.remove('hidden');
                modalAvatarImg.removeAttribute('src');
                modalAvatarImg.classList.add('hidden');
                modalDefaultSvg.classList.remove('hidden');
            }
        }
        renderAvatar(localStorage.getItem(avatarStorageKey));

        avatarTrigger.addEventListener('click', () => avatarModal.classList.remove('hidden'));
        closeAvatarModalBtn.addEventListener('click', () => avatarModal.classList.add('hidden'));
        avatarModal.addEventListener('click', (e) => {
            if (e.target === avatarModal) avatarModal.classList.add('hidden');
        });

        chooseAvatarBtn.addEventListener('click', () => avatarFileInput.click());
        avatarFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = 240;
                    canvas.height = 240;
                    const ctx = canvas.getContext('2d');
                    const minSide = Math.min(img.width, img.height);
                    ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, 240, 240);
                    const compressed = canvas.toDataURL('image/jpeg', 0.85);
                    localStorage.setItem(avatarStorageKey, compressed);
                    renderAvatar(compressed);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
            avatarFileInput.value = '';
        });

        resetAvatarBtn.addEventListener('click', () => {
            localStorage.removeItem(avatarStorageKey);
            renderAvatar(null);
        });

        // Đăng xuất -> ở lại sảnh dưới chế độ khách
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('hcmue_current_user');
            window.location.reload();
        });
    } else {
        guestControls.classList.remove('hidden');
        loggedInControls.classList.add('hidden');
    }

    // 2. Kho dữ liệu môn học & đề
    const RESOURCES_DATA = {
        THPT: {
            title: 'Đề thi & Tài liệu THPTQG (6 Môn)',
            items: [
                {
                    name: 'Toán học',
                    desc: 'Đề thi thử THPTQG, chuyên đề Hàm số, Tích phân, Hình học Oxyz',
                    exams: [
                        { title: 'Đề minh họa THPTQG 2026 - Môn Toán (Có lời giải)', meta: '50 câu • PDF Google Drive', driveUrl: '' },
                        { title: 'Chuyên đề Ứng dụng Đạo hàm & Khảo sát hàm số', meta: 'Tài liệu ôn tập • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Vật lý',
                    desc: 'Đề luyện tập Dao động cơ, Sóng, Điện xoay chiều, Vật lý hạt nhân',
                    exams: [
                        { title: 'Bộ 10 đề thi thử Vật lý chuẩn cấu trúc mới', meta: '40 câu • PDF Google Drive', driveUrl: '' }
                    ]
                },
                {
                    name: 'Hóa học',
                    desc: 'Tổng hợp đề thi thử chuẩn cấu trúc mới & bài tập vận dụng cao',
                    exams: [
                        { title: 'Tổng ôn Hóa hữu cơ & Este - Lipit trọng tâm', meta: 'Tài liệu chuyên đề • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Ngữ văn',
                    desc: 'Tài liệu nghị luận xã hội, nghị luận văn học & kỹ năng đọc hiểu',
                    exams: [
                        { title: 'Sổ tay dẫn chứng Nghị luận xã hội & Đề đọc hiểu mẫu', meta: 'Tài liệu PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Tiếng Anh',
                    desc: 'Đề luyện ngữ pháp, từ vựng, đọc điền & đọc hiểu THPTQG',
                    exams: [
                        { title: 'Đề thi thử Tiếng Anh THPTQG - Đề số 01', meta: '50 câu • Kèm đáp án chi tiết', driveUrl: '' }
                    ]
                },
                {
                    name: 'Tin học',
                    desc: 'Đề ôn tập thuật toán, lập trình C++/Python & cấu trúc dữ liệu',
                    exams: [
                        { title: 'Bộ đề ôn tập Tin học THPT & Tư duy thuật toán', meta: 'Tài liệu PDF', driveUrl: '' }
                    ]
                }
            ]
        },
        IELTS: {
            title: 'Kho Tài Liệu Luyện Thi IELTS',
            items: [
                {
                    name: 'IELTS Listening',
                    desc: 'Bộ đề Cambridge & bài luyện nghe phân theo từng dạng câu hỏi',
                    exams: [
                        { title: 'Cambridge IELTS - Full Listening Test 01 (PDF + Audio)', meta: '4 Sections • Google Drive', driveUrl: '' }
                    ]
                },
                {
                    name: 'IELTS Reading',
                    desc: 'Chiến thuật làm True/False/Not Given, Matching Headings & đề mẫu',
                    exams: [
                        { title: 'Bộ đề luyện IELTS Reading Academic kèm giải thích', meta: '3 Passages • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'IELTS Writing',
                    desc: 'Bài mẫu Task 1, Task 2 band 7.0+ và bộ từ vựng học thuật',
                    exams: [
                        { title: 'Tổng hợp bài mẫu IELTS Writing Task 1 & Task 2 chọn lọc', meta: 'PDF Google Drive', driveUrl: '' }
                    ]
                },
                {
                    name: 'IELTS Speaking',
                    desc: 'Bộ đề dự đoán Part 1, 2, 3 theo quý kèm ý tưởng trả lời',
                    exams: [
                        { title: 'Bộ câu hỏi & Sample Answers IELTS Speaking Part 1-2-3', meta: 'PDF Google Drive', driveUrl: '' }
                    ]
                }
            ]
        },
        VACT: {
            title: 'Luyện Đề Đánh Giá Năng Lực (VACT)',
            items: [
                {
                    name: 'Phần 1: Sử dụng ngôn ngữ',
                    desc: 'Đề luyện Tiếng Việt & Tiếng Anh chuẩn cấu trúc ĐHQG TP.HCM',
                    exams: [
                        { title: 'Chuyên đề Tiếng Việt & Tiếng Anh VACT - Tập 1', meta: '40 câu • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Phần 2: Toán học & Tư duy logic',
                    desc: 'Bài tập toán thực tế, suy luận logic và phân tích số liệu',
                    exams: [
                        { title: 'Tuyển tập bài toán Tư duy logic & Phân tích số liệu VACT', meta: '30 câu • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Phần 3: Giải quyết vấn đề',
                    desc: 'Tổ hợp câu hỏi Lý, Hóa, Sinh, Sử, Địa tích hợp thực tiễn',
                    exams: [
                        { title: 'Bộ câu hỏi Khoa học tự nhiên & Xã hội tích hợp VACT', meta: '50 câu • PDF', driveUrl: '' }
                    ]
                },
                {
                    name: 'Đề thi thử tổng hợp VACT',
                    desc: 'Bộ đề 120 câu bấm giờ 150 phút có đáp án chi tiết',
                    exams: [
                        { title: 'Đề thi thử ĐGNL ĐHQG TP.HCM (VACT) - Đề chuẩn 01', meta: '120 câu • PDF + Đáp án', driveUrl: '' }
                    ]
                }
            ]
        }
    };

    let lastRenderedSubjects = [];
    let lastPanelHeading = '';

    function renderSubjectCards(subjects, headingText) {
        lastRenderedSubjects = subjects;
        lastPanelHeading = headingText;

        panelTitle.textContent = headingText;
        panelSubtext.classList.remove('hidden');
        panelContent.classList.remove('hidden');
        examListBox.classList.add('hidden');

        if (subjects.length === 0) {
            panelContent.innerHTML = `<p style="color:#64748b; grid-column: 1 / -1;">Không tìm thấy môn học hoặc chuyên đề phù hợp với từ khóa.</p>`;
        } else {
            panelContent.innerHTML = subjects
                .map((sub, idx) => `
                    <div class="subject-item">
                        <div>
                            ${sub.category ? `<span class="subject-tag">${sub.category}</span>` : ''}
                            <h3>${sub.name}</h3>
                            <p>${sub.desc}</p>
                        </div>
                        <button type="button" class="btn-open-subject" data-sub-index="${idx}">
                            Xem danh sách đề (${sub.exams.length})
                        </button>
                    </div>
                `)
                .join('');
        }

        resourcePanel.classList.remove('hidden');
    }

    function openSubjectExams(subjectObj) {
        panelContent.classList.add('hidden');
        panelSubtext.classList.add('hidden');
        examListBox.classList.remove('hidden');
        examSubjectTitle.textContent = `Kho đề: ${subjectObj.name}`;

        examItemsContainer.innerHTML = subjectObj.exams
            .map((ex, i) => `
                <div class="exam-row-card">
                    <div class="exam-row-info">
                        <h4>${ex.title}</h4>
                        <span>${ex.meta} • ${ex.driveUrl ? 'Sẵn sàng mở' : 'Đang cập nhật file đề sau kỳ thi'}</span>
                    </div>
                    <button type="button" class="btn-launch-exam" data-exam-idx="${i}">
                        ${isLoggedIn ? (ex.driveUrl ? 'Mở đề (+20 XP)' : 'Xem thông báo') : 'Đăng nhập để lấy đề'}
                    </button>
                </div>
            `)
            .join('');

        examItemsContainer.querySelectorAll('.btn-launch-exam').forEach((btn) => {
            btn.addEventListener('click', () => {
                // Bắt buộc đăng nhập mới được lấy đề
                if (!isLoggedIn) {
                    alert('Vui lòng đăng nhập hoặc đăng ký tài khoản để mở tài liệu và tích lũy XP!');
                    window.location.href = SIGNIN_PAGE_URL;
                    return;
                }

                const exam = subjectObj.exams[Number(btn.dataset.examIdx)];
                if (!exam.driveUrl) {
                    alert(`Đề "${exam.title}" đang được biên soạn và sẽ cập nhật link Google Drive ngay sau kỳ thi!`);
                    return;
                }

                // Cộng +20 XP khi học sinh đã đăng nhập mở tài liệu thật
                currentUser.completedCount = (currentUser.completedCount || 0) + 1;
                localStorage.setItem('hcmue_current_user', JSON.stringify(currentUser));
                updateRankUI(currentUser.completedCount);

                if (currentUser.id) {
                    updateDoc(doc(db, 'users', currentUser.id), {
                        completedCount: increment(1)
                    }).catch(console.error);
                }

                window.open(exam.driveUrl, '_blank', 'noopener');
            });
        });
    }

    panelContent.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-open-subject');
        if (!btn) return;
        const sub = lastRenderedSubjects[Number(btn.dataset.subIndex)];
        if (sub) openSubjectExams(sub);
    });

    backToSubjectsBtn.addEventListener('click', () => {
        renderSubjectCards(lastRenderedSubjects, lastPanelHeading);
    });

    categoryButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.category;
            const data = RESOURCES_DATA[key];
            if (!data) return;
            const taggedItems = data.items.map((item) => ({ ...item, category: key }));
            renderSubjectCards(taggedItems, data.title);
            resourcePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    });

    quickSearchInput.addEventListener('input', (e) => {
        const keyword = e.target.value.trim().toLowerCase();
        clearSearchBtn.classList.toggle('hidden', !keyword);

        if (!keyword) {
            resourcePanel.classList.add('hidden');
            return;
        }

        const matched = [];
        Object.entries(RESOURCES_DATA).forEach(([catKey, catVal]) => {
            catVal.items.forEach((item) => {
                const inSubject = item.name.toLowerCase().includes(keyword) || item.desc.toLowerCase().includes(keyword);
                const inExams = item.exams.some((ex) => ex.title.toLowerCase().includes(keyword));
                if (inSubject || inExams) {
                    matched.push({ ...item, category: catKey });
                }
            });
        });

        renderSubjectCards(matched, `Kết quả tìm kiếm cho "${e.target.value.trim()}" (${matched.length})`);
    });

    clearSearchBtn.addEventListener('click', () => {
        quickSearchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        resourcePanel.classList.add('hidden');
    });

    closePanelBtn.addEventListener('click', () => {
        resourcePanel.classList.add('hidden');
    });
}); 