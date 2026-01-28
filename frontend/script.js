document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const messageInput = document.getElementById('messageInput');
    const userTypeSelect = document.getElementById('userType');
    const scenarioSelect = document.getElementById('scenario');
    const analyzeBtn = document.getElementById('analyzeBtn');

    const resultSection = document.getElementById('resultSection');
    const inputSection = document.querySelector('.input-section');
    const riskBadge = document.getElementById('riskBadge');
    const riskReason = document.getElementById('riskReason');
    const riskAdvice = document.getElementById('riskAdvice');
    const resetBtn = document.getElementById('resetBtn');
    const statusBar = document.getElementById('statusBar');
    const sampleChips = document.querySelectorAll('#sampleChips .chip');

    // API Endpoint (configured in index.html)
    const API_URL = `${window.BACKEND_URL || 'http://127.0.0.1:8000'}/analyze`;
    const HEALTH_URL = `${window.BACKEND_URL || 'http://127.0.0.1:8000'}/`;

    // Event Listeners
    analyzeBtn.addEventListener('click', handleAnalysis);
    resetBtn.addEventListener('click', resetForm);
    sampleChips.forEach(chip => {
        chip.addEventListener('click', () => {
            messageInput.value = chip.dataset.sample;
        });
    });

    // Check backend connectivity on load
    checkBackendConnection();

    async function handleAnalysis() {
        // Validation
        const message = messageInput.value.trim();
        if (!message) {
            alert('Please paste a message to analyze.');
            return;
        }

        // Logic
        setLoading(true);

        const payload = {
            message: message,
            user_type: userTypeSelect.value,
            scenario: scenarioSelect.value
        };

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(data.detail || `Analysis failed (${response.status}). Check backend logs.`);
            }

            const data = await response.json();
            displayResult(data);
            setStatus('Analysis complete.', 'success');
        } catch (error) {
            console.error('Fetch error:', error);
            setStatus(
                error.message.includes('Failed to fetch')
                    ? `Failed to reach backend at ${window.BACKEND_URL}. Is the server running?`
                    : error.message || 'Unexpected error. Make sure the backend is running.',
                'error'
            );
            setLoading(false);
        }
    }

    function displayResult(data) {
        setLoading(false);

        // Hide input, show result
        inputSection.classList.add('hidden');
        resultSection.classList.remove('hidden');

        // Update Content
        riskReason.textContent = data.reason;
        riskAdvice.textContent = data.advice;

        // Update Badge
        riskBadge.textContent = data.risk_level + ' Risk';

        // Reset classes
        riskBadge.className = 'badge';

        // Add color class
        const level = data.risk_level.toLowerCase();
        if (level.includes('low')) {
            riskBadge.classList.add('low');
        } else if (level.includes('medium')) {
            riskBadge.classList.add('medium');
        } else if (level.includes('high')) {
            riskBadge.classList.add('high');
        } else {
            riskBadge.classList.add('medium'); // Default
        }
    }

    function resetForm() {
        // Show input, hide result
        resultSection.classList.add('hidden');
        inputSection.classList.remove('hidden');

        // Clear message but keep dropdowns
        messageInput.value = '';
        riskBadge.textContent = 'Analyzing...';
        riskBadge.className = 'badge';
        riskReason.textContent = '...';
        riskAdvice.textContent = '...';
        setStatus('Ready for a new analysis.', 'info');
    }

    function setLoading(isLoading) {
        if (isLoading) {
            analyzeBtn.textContent = 'Analyzing...';
            analyzeBtn.disabled = true;
            setStatus('Connecting to SafePath AI...', 'info');
        } else {
            analyzeBtn.textContent = 'Analyze Risk';
            analyzeBtn.disabled = false;
        }
    }

    function setStatus(message, type = 'info') {
        if (!statusBar) return;
        statusBar.textContent = message;
        statusBar.className = 'status-bar';
        if (type === 'success') statusBar.classList.add('success');
        if (type === 'error') statusBar.classList.add('error');
        statusBar.classList.remove('hidden');
    }

    async function checkBackendConnection() {
        try {
            const response = await fetch(HEALTH_URL, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                setStatus(`✓ Connected to SafePath AI backend at ${window.BACKEND_URL}`, 'success');
            } else {
                setStatus(`⚠ Backend returned ${response.status}. Please refresh.`, 'error');
            }
        } catch (error) {
            console.error('Backend connection check failed:', error);
            setStatus(
                `✗ Cannot reach backend at ${window.BACKEND_URL}. Start: uvicorn backend.main:app --reload --port 8000`,
                'error'
            );
        }
    }
});
