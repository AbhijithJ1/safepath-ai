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
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			if (!response.ok) throw new Error('API error');
			const data = await response.json();
			showResult(data);
		} catch (err) {
			alert('Could not analyze message. Backend may be offline.');
		} finally {
			setLoading(false);
		}
	}
	function showResult(data) {
		resultSection.classList.remove('hidden');
		inputSection.classList.add('hidden');
		riskBadge.textContent = data.risk_level || 'Unknown';
		riskBadge.className = `risk-badge risk-${(data.risk_level || '').toLowerCase()}`;
		riskReason.textContent = data.reason || '';
		riskAdvice.textContent = data.advice || '';
	}
	function resetForm() {
		resultSection.classList.add('hidden');
		inputSection.classList.remove('hidden');
		messageInput.value = '';
		riskBadge.textContent = '';
		riskBadge.className = 'risk-badge';
		riskReason.textContent = '';
		riskAdvice.textContent = '';
	}
	function setLoading(isLoading) {
		analyzeBtn.disabled = isLoading;
		analyzeBtn.textContent = isLoading ? 'Analyzing...' : 'Analyze';
	}
	async function checkBackendConnection() {
		try {
			const res = await fetch(HEALTH_URL);
			if (res.ok) {
				statusBar.textContent = 'Connected to backend';
				statusBar.classList.remove('hidden');
			} else {
				throw new Error();
			}
		} catch {
			statusBar.textContent = 'Backend not reachable';
			statusBar.classList.remove('hidden');
			statusBar.style.background = '#FCA5A5';
		}
	}
});