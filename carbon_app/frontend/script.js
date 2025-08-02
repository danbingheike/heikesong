// 後端 API 的基礎網址，請確保與您的 Flask 後端運行端口一致
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// 模擬的使用者 ID (黑客松專案中簡化處理)
const USER_ID = 'user_001';

// --- DOM 元素引用 ---
// 儀表板
const totalCarbonReductionEl = document.getElementById('total-carbon-reduction');
const totalPointsEl = document.getElementById('total-points');
const ridesCompletedEl = document.getElementById('rides-completed');
const startRideBtn = document.getElementById('start-ride-btn');
const endRideBtn = document.getElementById('end-ride-btn');
const rideStatusContainer = document.getElementById('ride-status-container');
const rideStatusEl = document.getElementById('ride-status');
const rideTimerEl = document.getElementById('ride-timer');
const simulatedDistanceEl = document.getElementById('simulated-distance');
const messageBox = document.getElementById('message-box');

// 點數與商家
const currentPointsBalanceEl = document.getElementById('current-points-balance');

// 個人頁面
const profileUserIdEl = document.getElementById('profile-user-id');
const profileTotalDistanceEl = document.getElementById('profile-total-distance');
const rideHistoryListEl = document.getElementById('ride-history-list');

// 導航按鈕和內容區塊
const navButtons = document.querySelectorAll('.nav-btn');
const contentSections = document.querySelectorAll('.content-section');

let rideStartTime = null; // 騎行開始時間
let timerInterval = null; // 計時器間隔 ID
let isRiding = false; // 追蹤是否正在騎行

// --- 輔助函式 ---

// 顯示訊息的函式
function showMessage(message, type = 'info') {
    messageBox.innerText = message;
    messageBox.className = `p-3 rounded-lg mb-4 text-center ${type === 'success' ? 'bg-green-100 text-green-700' : type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`;
    messageBox.classList.remove('hidden');
    // 訊息顯示 5 秒後自動消失
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 5000);
}

// 顯示/隱藏載入指示器
function setLoadingState(elementId, isLoading) {
    const element = document.getElementById(elementId);
    if (element) {
        const loadingText = element.querySelector('.loading-text');
        const loadingSpinner = element.querySelector('.loading-spinner');
        if (loadingText && loadingSpinner) {
            if (isLoading) {
                loadingText.classList.remove('hidden');
                loadingSpinner.classList.remove('hidden');
                element.classList.add('flex', 'items-center', 'justify-center'); // 居中對齊
            } else {
                loadingText.classList.add('hidden');
                loadingSpinner.classList.add('hidden');
                element.classList.remove('flex', 'items-center', 'justify-center');
            }
        }
    }
}

// 更新儀表板數據的函式
async function updateDashboard() {
    setLoadingState('total-carbon-reduction', true);
    setLoadingState('total-points', true);
    setLoadingState('rides-completed', true);
    setLoadingState('current-points-balance', true);
    setLoadingState('profile-total-distance', true);

    try {
        const response = await fetch(`${API_BASE_URL}/user/${USER_ID}/stats`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        totalCarbonReductionEl.innerText = `${data.totalCarbonReduction} 公斤 CO2e`;
        totalPointsEl.innerText = `${data.totalPoints} 點`;
        ridesCompletedEl.innerText = `${data.ridesCompleted} 次`;
        currentPointsBalanceEl.innerText = `${data.totalPoints} 點`; // 更新點數頁面
        profileTotalDistanceEl.innerText = `${data.totalDistanceKm.toFixed(2)} 公里`; // 更新個人頁面總里程
    } catch (error) {
        console.error('更新儀表板失敗:', error);
        showMessage('無法載入數據，請檢查後端服務是否已啟動 (例如：在 VS Code 終端機中執行 `python app.py`)。', 'error');
        // 顯示錯誤時，將數據顯示為 N/A
        totalCarbonReductionEl.innerText = `N/A 公斤 CO2e`;
        totalPointsEl.innerText = `N/A 點`;
        ridesCompletedEl.innerText = `N/A 次`;
        currentPointsBalanceEl.innerText = `N/A 點`;
        profileTotalDistanceEl.innerText = `N/A 公里`;
    } finally {
        setLoadingState('total-carbon-reduction', false);
        setLoadingState('total-points', false);
        setLoadingState('rides-completed', false);
        setLoadingState('current-points-balance', false);
        setLoadingState('profile-total-distance', false);
    }
}

// 更新騎行紀錄 (模擬)
async function updateRideHistory() {
    setLoadingState('ride-history-list', true);
    try {
        const response = await fetch(`${API_BASE_URL}/user/${USER_ID}/history`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const history = await response.json();
        rideHistoryListEl.innerHTML = ''; // 清空現有紀錄

        if (history.length === 0) {
            rideHistoryListEl.innerHTML = '<p class="text-gray-500 text-center">目前沒有騎行紀錄。</p>';
            return;
        }

        history.forEach(ride => {
            const rideItem = document.createElement('div');
            rideItem.className = 'bg-white p-3 rounded-lg shadow-sm';
            rideItem.innerHTML = `
                <p class="font-semibold text-gray-800">日期：${new Date(ride.timestamp).toLocaleString()}</p>
                <p class="text-gray-700">里程：${ride.distance.toFixed(2)} 公里</p>
                <p class="text-gray-700">減碳：${ride.carbonReduction.toFixed(2)} 公斤 CO2e</p>
                <p class="text-gray-700">獲得點數：${ride.pointsEarned} 點</p>
            `;
            rideHistoryListEl.appendChild(rideItem);
        });
    } catch (error) {
        console.error('更新騎行紀錄失敗:', error);
        showMessage('無法載入騎行紀錄，請檢查後端服務。', 'error');
        rideHistoryListEl.innerHTML = '<p class="text-red-500 text-center">載入騎行紀錄失敗。</p>';
    } finally {
        setLoadingState('ride-history-list', false);
    }
}

// 開始計時器
function startTimer() {
    rideStartTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsedTime = Date.now() - rideStartTime; // 毫秒
        const seconds = Math.floor(elapsedTime / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        rideTimerEl.innerText = `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
        // 模擬里程：每秒增加 0.01 公里 (可調整，模擬時速 36km/h)
        simulatedDistanceEl.innerText = `${(seconds * 0.01).toFixed(2)} 公里`;
    }, 1000);
}

// 停止計時器
function stopTimer() {
    clearInterval(timerInterval);
    rideStartTime = null;
    rideTimerEl.innerText = '00:00';
    simulatedDistanceEl.innerText = '0.00 公里';
}

// --- 事件監聽器 ---

// 處理開始騎行
startRideBtn.addEventListener('click', async () => {
    if (isRiding) return; // 避免重複點擊

    try {
        showMessage('正在租借電動車...', 'info');
        // 禁用按鈕防止重複點擊
        startRideBtn.disabled = true; 
        endRideBtn.disabled = true;

        const response = await fetch(`${API_BASE_URL}/start_ride`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: USER_ID })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        showMessage(result.message, 'success');

        // 更新 UI 狀態
        isRiding = true;
        startRideBtn.classList.add('hidden');
        endRideBtn.classList.remove('hidden');
        rideStatusContainer.classList.remove('hidden');
        rideStatusEl.innerText = '騎行中';
        startTimer(); // 開始計時

    } catch (error) {
        console.error('開始騎行失敗:', error);
        showMessage(`租借失敗: ${error.message}。請確認後端服務已啟動。`, 'error');
    } finally {
        // 無論成功失敗都重新啟用按鈕
        startRideBtn.disabled = false;
        endRideBtn.disabled = false;
    }
});

// 處理結束騎行
endRideBtn.addEventListener('click', async () => {
    if (!isRiding) return; // 避免重複點擊

    try {
        showMessage('正在歸還電動車...', 'info');
        // 禁用按鈕防止重複點擊
        startRideBtn.disabled = true;
        endRideBtn.disabled = true;

        const simulatedDistance = parseFloat(simulatedDistanceEl.innerText); // 獲取模擬里程
        const response = await fetch(`${API_BASE_URL}/end_ride`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: USER_ID, distance: simulatedDistance })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        showMessage(result.message, 'success');

        // 更新 UI 狀態
        isRiding = false;
        stopTimer(); // 停止計時
        endRideBtn.classList.add('hidden');
        startRideBtn.classList.remove('hidden');
        rideStatusContainer.classList.add('hidden');
        rideStatusEl.innerText = '未騎行';
        updateDashboard(); // 更新儀表板數據
        updateRideHistory(); // 更新騎行紀錄

    } catch (error) {
        console.error('結束騎行失敗:', error);
        showMessage(`歸還失敗: ${error.message}。請確認後端服務已啟動。`, 'error');
    } finally {
        // 無論成功失敗都重新啟用按鈕
        startRideBtn.disabled = false;
        endRideBtn.disabled = false;
    }
});

// 導航按鈕點擊事件
navButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetId = button.dataset.target;

        // 隱藏所有內容區塊
        contentSections.forEach(section => {
            section.classList.add('hidden');
        });

        // 顯示目標內容區塊
        document.getElementById(targetId).classList.remove('hidden');

        // 更新導航按鈕的 active 狀態
        navButtons.forEach(btn => btn.classList.remove('active-nav-btn'));
        button.classList.add('active-nav-btn');

        // 如果切換到個人頁面，更新騎行紀錄
        if (targetId === 'profile-section') {
            updateRideHistory();
        }
    });
});

// 頁面載入時的初始化
document.addEventListener('DOMContentLoaded', () => {
    updateDashboard(); // 載入儀表板數據
    profileUserIdEl.innerText = USER_ID; // 顯示使用者 ID
    // 預設顯示儀表板
    document.getElementById('dashboard-section').classList.remove('hidden');
    document.querySelector('.nav-btn[data-target="dashboard-section"]').classList.add('active-nav-btn');
});
