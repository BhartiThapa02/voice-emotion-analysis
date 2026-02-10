let emotionChart = null;
let distributionChart = null;
let emotionsData = [];

const fileInput = document.getElementById('audioFile');
const analyzeBtn = document.getElementById('analyzeBtn');
const fileInfo = document.getElementById('fileInfo');
const loading = document.getElementById('loading');
const dashboard = document.getElementById('dashboard');
const errorMessage = document.getElementById('errorMessage');

if (fileInput) {
    fileInput.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file) {
            fileInfo.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
            analyzeBtn.disabled = false;
            hideError();
        } else {
            fileInfo.textContent = '';
            analyzeBtn.disabled = true;
        }
    });
}

if (analyzeBtn) {
    analyzeBtn.addEventListener('click', async function () {
        const file = fileInput.files[0];
        if (!file) return;

        analyzeBtn.disabled = true;
        loading.style.display = 'block';
        dashboard.style.display = 'none';
        hideError();

        const formData = new FormData();
        formData.append('audio', file);

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                emotionsData = data.emotions;
                displayDashboard(data);
            } else {
                showError(data.error || 'Failed to analyze audio');
            }
        } catch (error) {
            showError('Error: ' + error.message);
        } finally {
            analyzeBtn.disabled = false;
            loading.style.display = 'none';
        }
    });
}

function displayDashboard(data) {
    dashboard.style.display = 'block';

    const duration = data.duration;
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    document.getElementById('totalDuration').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    document.getElementById('totalSamples').textContent = data.total_samples;

    let emotionChanges = 0;
    for (let i = 1; i < emotionsData.length; i++) {
        if (emotionsData[i].emotion !== emotionsData[i - 1].emotion) {
            emotionChanges++;
        }
    }
    document.getElementById('emotionChanges').textContent = emotionChanges;

    const emotionCounts = {};
    emotionsData.forEach(e => {
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
    });
    const dominantEmotion = Object.keys(emotionCounts).reduce((a, b) =>
        emotionCounts[a] > emotionCounts[b] ? a : b
    );
    document.getElementById('dominantEmotion').textContent = dominantEmotion;

    createTimelineChart();
    createDistributionChart();
    createTimelineList();
}

function createTimelineChart() {
    const ctx = document.getElementById('emotionChart').getContext('2d');

    if (emotionChart) {
        emotionChart.destroy();
    }

    const emotionColors = {
        'Happy': '#ffc107',
        'Sad': '#17a2b8',
        'Angry': '#dc3545',
        'Neutral': '#6c757d',
        'Calm': '#28a745',
        'Anxious': '#fd7e14'
    };

    const emotionLabels = emotionsData.map(e =>
        `${Math.floor(e.time / 60)}:${Math.floor(e.time % 60).toString().padStart(2, '0')}`
    );
    const emotionValues = emotionsData.map(e => {
        const emotionMap = { 'Happy': 5, 'Sad': 1, 'Angry': 2, 'Neutral': 3, 'Calm': 4, 'Anxious': 2.5 };
        return emotionMap[e.emotion] || 3;
    });
    const colors = emotionsData.map(e => emotionColors[e.emotion] || '#6c757d');

    emotionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: emotionLabels,
            datasets: [{
                label: 'Emotion Over Time',
                data: emotionValues,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 2,
                pointRadius: 4,
                pointBackgroundColor: colors,
                pointBorderColor: colors,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 6,
                    ticks: {
                        stepSize: 1,
                        callback: function (value) {
                            const emotions = ['', 'Sad', 'Angry', 'Neutral', 'Calm', 'Happy', ''];
                            return emotions[value] || '';
                        }
                    }
                },
                x: {
                    ticks: {
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const index = context.dataIndex;
                            const emotion = emotionsData[index].emotion;
                            const confidence = (emotionsData[index].confidence * 100).toFixed(1);
                            return `${emotion} (${confidence}% confidence)`;
                        }
                    }
                }
            }
        }
    });
}

function createDistributionChart() {
    const ctx = document.getElementById('distributionChart').getContext('2d');

    if (distributionChart) {
        distributionChart.destroy();
    }

    const emotionCounts = {};
    emotionsData.forEach(e => {
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
    });

    const emotionColors = {
        'Happy': '#ffc107',
        'Sad': '#17a2b8',
        'Angry': '#dc3545',
        'Neutral': '#6c757d',
        'Calm': '#28a745',
        'Anxious': '#fd7e14'
    };

    distributionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(emotionCounts),
            datasets: [{
                data: Object.values(emotionCounts),
                backgroundColor: Object.keys(emotionCounts).map(e => emotionColors[e] || '#6c757d'),
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = emotionsData.length;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function createTimelineList() {
    const timelineContent = document.getElementById('timelineContent');
    timelineContent.innerHTML = '';

    let lastEmotion = null;
    emotionsData.forEach((emotion, index) => {
        if (emotion.emotion !== lastEmotion || index === 0) {
            const item = document.createElement('div');
            item.className = `timeline-item ${emotion.emotion.toLowerCase()}`;

            const timeStr = `${emotion.minute.toString().padStart(2, '0')}:${emotion.second.toString().padStart(2, '0')}`;
            const confidence = (emotion.confidence * 100).toFixed(1);

            item.innerHTML = `
                <div class="timeline-time">${timeStr}</div>
                <div class="timeline-emotion">${emotion.emotion}</div>
                <div class="timeline-confidence">${confidence}% confidence</div>
            `;

            timelineContent.appendChild(item);
            lastEmotion = emotion.emotion;
        }
    });
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

function hideError() {
    errorMessage.style.display = 'none';
}


