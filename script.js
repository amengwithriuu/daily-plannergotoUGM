// Data Storage Keys
const STORAGE_KEYS = {
    CATEGORIES: 'dailyPlanner_categories',
    TASKS: 'dailyPlanner_tasks',
    STREAK: 'dailyPlanner_streak',
    LAST_DATE: 'dailyPlanner_lastDate',
    HAID_MODE: 'dailyPlanner_haidMode',
    WEEKLY_PROGRESS: 'dailyPlanner_weeklyProgress'
};

// Motivational Quotes
const quotes = [
    "Barangsiapa yang menempuh jalan untuk menuntut ilmu, maka Allah akan memudahkan baginya jalan menuju surga. (HR. Muslim)",
    "Sesungguhnya Allah tidak akan mengubah keadaan suatu kaum sehingga mereka mengubah keadaan mereka sendiri. (QS. Ar-Ra'd: 11)",
    "Dan bahwa manusia hanya memperoleh apa yang telah diusahakannya. (QS. An-Najm: 39)",
    "Maka sesungguhnya bersama kesulitan ada kemudahan. (QS. Al-Insyirah: 5)",
    "Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan.",
    "Mimpimu menuju Psikologi UGM bukan hanya impian, tapi janji yang harus kamu tepati pada dirimu sendiri.",
    "Setiap dzikir, setiap doa, setiap usaha yang kamu lakukan hari ini adalah investasi untuk masa depanmu.",
    "Konsisten adalah kunci. Terus melangkah meskipun pelan, yang penting tidak berhenti."
];

// Global Variables
let categories = [];
let tasks = [];
let chart = null;

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    loadData();
    checkNewDay();
    updateDashboard();
    renderCategories();
    updateChart();
    displayRandomQuote();
}

// Setup Event Listeners
function setupEventListeners() {
    // Add Category Button
    document.getElementById('addCategoryBtn').addEventListener('click', openCategoryModal);
    
    // Save Category Button
    document.getElementById('saveCategoryBtn').addEventListener('click', saveCategory);
    
    // Save Task Button
    document.getElementById('saveTaskBtn').addEventListener('click', saveTask);
    
    // Haid Toggle
    document.getElementById('haidToggle').addEventListener('change', handleHaidToggle);
    
    // Reset Day Button
    document.getElementById('resetDayBtn').addEventListener('click', resetDay);
    
    // Close Modal Buttons
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            closeModals();
        }
    });
}

// Load Data from Local Storage
function loadData() {
    categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES)) || getDefaultCategories();
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.TASKS)) || [];
    
    // Load Haid Mode
    const haidMode = localStorage.getItem(STORAGE_KEYS.HAID_MODE) === 'true';
    document.getElementById('haidToggle').checked = haidMode;
}

// Default Categories
function getDefaultCategories() {
    return [
        { id: generateId(), name: 'Sholat', icon: '🕌', excludeOnHaid: true },
        { id: generateId(), name: "Qur'an", icon: '📖', excludeOnHaid: false },
        { id: generateId(), name: 'Dzikir', icon: '📿', excludeOnHaid: false },
        { id: generateId(), name: 'Sunnah', icon: '✨', excludeOnHaid: false },
        { id: generateId(), name: 'Belajar', icon: '📚', excludeOnHaid: false }
    ];
}

// Save Data to Local Storage
function saveData() {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
}

// Check if it's a new day
function checkNewDay() {
    const today = new Date().toDateString();
    const lastDate = localStorage.getItem(STORAGE_KEYS.LAST_DATE);
    
    if (lastDate !== today) {
        // New day - save yesterday's progress
        saveYesterdayProgress();
        
        // Check streak
        if (lastDate) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            
            if (lastDate === yesterday.toDateString()) {
                // Consecutive day - check if targets were met
                if (wereTargetsMetYesterday()) {
                    incrementStreak();
                } else {
                    resetStreak();
                }
            } else {
                // Gap in days - reset streak
                resetStreak();
            }
        }
        
        // Reset task completion for new day
        tasks.forEach(task => task.completed = false);
        saveData();
        
        localStorage.setItem(STORAGE_KEYS.LAST_DATE, today);
    }
}

// Save yesterday's progress
function saveYesterdayProgress() {
    const progress = calculateProgress();
    const weeklyProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.WEEKLY_PROGRESS)) || [];
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    weeklyProgress.push({
        date: yesterday.toDateString(),
        progress: progress
    });
    
    // Keep only last 7 days
    if (weeklyProgress.length > 7) {
        weeklyProgress.shift();
    }
    
    localStorage.setItem(STORAGE_KEYS.WEEKLY_PROGRESS, JSON.stringify(weeklyProgress));
}

// Check if targets were met yesterday
function wereTargetsMetYesterday() {
    const weeklyProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.WEEKLY_PROGRESS)) || [];
    if (weeklyProgress.length === 0) return false;
    
    const lastProgress = weeklyProgress[weeklyProgress.length - 1];
    return lastProgress.progress === 100;
}

// Increment Streak
function incrementStreak() {
    const currentStreak = parseInt(localStorage.getItem(STORAGE_KEYS.STREAK)) || 0;
    localStorage.setItem(STORAGE_KEYS.STREAK, currentStreak + 1);
}

// Reset Streak
function resetStreak() {
    localStorage.setItem(STORAGE_KEYS.STREAK, '0');
}

// Update Dashboard
function updateDashboard() {
    // Update Date
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('id-ID', options);
    document.getElementById('currentDate').textContent = dateStr;
    
    // Update Streak
    const streak = localStorage.getItem(STORAGE_KEYS.STREAK) || 0;
    document.getElementById('currentStreak').textContent = `${streak} Hari`;
    
    // Update Progress
    const progress = calculateProgress();
    document.getElementById('dailyProgress').style.width = `${progress}%`;
    document.getElementById('progressPercent').textContent = `${progress}%`;
}

// Calculate Progress
function calculateProgress() {
    const haidMode = localStorage.getItem(STORAGE_KEYS.HAID_MODE) === 'true';
    
    let totalTargets = 0;
    let completedTargets = 0;
    
    tasks.forEach(task => {
        if (!task.isDailyTarget) return;
        
        const category = categories.find(c => c.id === task.categoryId);
        if (haidMode && category && category.excludeOnHaid) return;
        
        totalTargets++;
        if (task.completed) completedTargets++;
    });
    
    if (totalTargets === 0) return 0;
    return Math.round((completedTargets / totalTargets) * 100);
}

// Display Random Quote
function displayRandomQuote() {
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
    document.getElementById('motivationalQuote').textContent = `"${randomQuote}"`;
}

// Render Categories
function renderCategories() {
    const container = document.getElementById('categoriesContainer');
    container.innerHTML = '';
    
    categories.forEach(category => {
        const categoryEl = createCategoryElement(category);
        container.appendChild(categoryEl);
    });
}

// Create Category Element
function createCategoryElement(category) {
    const categoryTasks = tasks.filter(t => t.categoryId === category.id);
    const totalTasks = categoryTasks.filter(t => t.isDailyTarget).length;
    const completedTasks = categoryTasks.filter(t => t.isDailyTarget && t.completed).length;
    
    const haidMode = localStorage.getItem(STORAGE_KEYS.HAID_MODE) === 'true';
    const isExcluded = haidMode && category.excludeOnHaid;
    
    const div = document.createElement('div');
    div.className = 'category';
    div.innerHTML = `
        <div class="category-header">
            <div class="category-title">
                <span class="category-icon">${category.icon}</span>
                <span>${category.name}</span>
            </div>
            <div class="category-info">
                <span class="category-progress">${isExcluded ? 'Dikecualikan' : `${completedTasks}/${totalTasks}`}</span>
                <div class="category-actions">
                    <button class="icon-btn" onclick="deleteCategory('${category.id}')" title="Hapus Kategori">🗑️</button>
                </div>
                <span class="category-arrow">▼</span>
            </div>
        </div>
        <div class="category-content">
            <div class="tasks-list">
                ${renderTasksList(categoryTasks, category.id)}
                <button class="add-task-btn" onclick="openTaskModal('${category.id}')">+ Tambah Task</button>
            </div>
        </div>
    `;
    
    // Toggle category
    div.querySelector('.category-header').addEventListener('click', function(e) {
        if (!e.target.classList.contains('icon-btn') && !e.target.closest('.icon-btn')) {
            div.classList.toggle('active');
        }
    });
    
    return div;
}

// Render Tasks List
function renderTasksList(categoryTasks, categoryId) {
    if (categoryTasks.length === 0) {
        return '<p style="text-align: center; color: var(--text-light); padding: 20px;">Belum ada task</p>';
    }
    
    return categoryTasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                   onchange="toggleTask('${task.id}')">
            <span class="task-name">${task.name}</span>
            ${task.isDailyTarget ? '<span class="task-badge">Target</span>' : ''}
            <button class="icon-btn" onclick="deleteTask('${task.id}')" title="Hapus Task">🗑️</button>
        </div>
    `).join('');
}

// Open Category Modal
function openCategoryModal() {
    document.getElementById('categoryNameInput').value = '';
    document.getElementById('categoryIconInput').value = '';
    document.getElementById('categoryModal').classList.add('active');
}

// Save Category
function saveCategory() {
    const name = document.getElementById('categoryNameInput').value.trim();
    const icon = document.getElementById('categoryIconInput').value.trim() || '📌';
    
    if (!name) {
        alert('Nama kategori tidak boleh kosong!');
        return;
    }
    
    const newCategory = {
        id: generateId(),
        name: name,
        icon: icon,
        excludeOnHaid: name.toLowerCase().includes('sholat') || name.toLowerCase().includes('salat')
    };
    
    categories.push(newCategory);
    saveData();
    renderCategories();
    closeModals();
}

// Delete Category
function deleteCategory(categoryId) {
    if (!confirm('Hapus kategori ini? Semua task di dalamnya akan ikut terhapus.')) {
        return;
    }
    
    categories = categories.filter(c => c.id !== categoryId);
    tasks = tasks.filter(t => t.categoryId !== categoryId);
    saveData();
    renderCategories();
    updateDashboard();
}

// Open Task Modal
function openTaskModal(categoryId) {
    document.getElementById('taskCategoryId').value = categoryId;
    document.getElementById('taskNameInput').value = '';
    document.getElementById('taskDailyTarget').checked = true;
    document.getElementById('taskModalTitle').textContent = 'Tambah Task Baru';
    document.getElementById('taskModal').classList.add('active');
}

// Save Task
function saveTask() {
    const categoryId = document.getElementById('taskCategoryId').value;
    const name = document.getElementById('taskNameInput').value.trim();
    const isDailyTarget = document.getElementById('taskDailyTarget').checked;
    
    if (!name) {
        alert('Nama task tidak boleh kosong!');
        return;
    }
    
    const newTask = {
        id: generateId(),
        categoryId: categoryId,
        name: name,
        isDailyTarget: isDailyTarget,
        completed: false
    };
    
    tasks.push(newTask);
    saveData();
    renderCategories();
    updateDashboard();
    closeModals();
}

// Toggle Task
function toggleTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveData();
        renderCategories();
        updateDashboard();
    }
}

// Delete Task
function deleteTask(taskId) {
    if (!confirm('Hapus task ini?')) {
        return;
    }
    
    tasks = tasks.filter(t => t.id !== taskId);
    saveData();
    renderCategories();
    updateDashboard();
}

// Handle Haid Toggle
function handleHaidToggle(event) {
    const isHaidMode = event.target.checked;
    localStorage.setItem(STORAGE_KEYS.HAID_MODE, isHaidMode);
    renderCategories();
    updateDashboard();
}

// Reset Day
function resetDay() {
    if (!confirm('Reset semua progress hari ini?')) {
        return;
    }
    
    tasks.forEach(task => task.completed = false);
    saveData();
    renderCategories();
    updateDashboard();
}

// Close Modals
function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
}

// Update Chart
function updateChart() {
    const weeklyProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.WEEKLY_PROGRESS)) || [];
    
    // Prepare data for last 7 days
    const labels = [];
    const data = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        const dateStr = date.toDateString();
        const dayName = date.toLocaleDateString('id-ID', { weekday: 'short' });
        
        labels.push(dayName);
        
        const progressData = weeklyProgress.find(p => p.date === dateStr);
        if (i === 0) {
            // Today
            data.push(calculateProgress());
        } else {
            data.push(progressData ? progressData.progress : 0);
        }
    }
    
    const ctx = document.getElementById('progressChart').getContext('2d');
    
    if (chart) {
        chart.destroy();
    }
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Progress (%)',
                data: data,
                backgroundColor: 'rgba(212, 184, 150, 0.2)',
                borderColor: '#D4B896',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#C4A77D',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

// Generate Unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Update chart every minute
setInterval(updateChart, 60000);
