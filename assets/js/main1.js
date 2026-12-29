'use strict';

(function () {
	var soundButton = document.querySelector('.clock-sound');
	var hourHand = document.querySelector('.clock-loader__hand--hour');
	var minuteHand = document.querySelector('.clock-loader__hand--minute');
	var secondHand = document.querySelector('.clock-loader__hand--second');

	if (!hourHand || !minuteHand || !secondHand) {
		return;
	}

	function syncClock() {
		// Botswana Standard Time (CAT / UTC+2)
		var botswanaTime = new Date(Date.now() + 2 * 60 * 60 * 1000);
		var hours = botswanaTime.getUTCHours();
		var minutes = botswanaTime.getUTCMinutes();
		var seconds = botswanaTime.getUTCSeconds();
		var fractionalSecond = botswanaTime.getUTCMilliseconds() / 1000;
		var secondOffset = seconds + fractionalSecond;
		var minuteOffset = minutes * 60 + secondOffset;
		var hourOffset = (hours % 12) * 3600 + minuteOffset;

		secondHand.style.animationDelay = '-' + secondOffset + 's';
		minuteHand.style.animationDelay = '-' + minuteOffset + 's';
		hourHand.style.animationDelay = '-' + hourOffset + 's';
	}

	syncClock();
	document.addEventListener('visibilitychange', function () {
		if (!document.hidden) {
			syncClock();
		}
	});

	if (!soundButton) {
		return;
	}

	var AudioContext = window.AudioContext || window.webkitAudioContext;
	var audioContext;
	var tickTimer;
	var isTick = true;

	function playTick() {
		if (!audioContext || audioContext.state !== 'running') {
			return;
		}

		var now = audioContext.currentTime;
		var oscillator = audioContext.createOscillator();
		var volume = audioContext.createGain();

		// Warm, clearly audible mechanical watch escapement ("tick-tock")
		var startFreq = isTick ? 1450 : 1180;
		var endFreq = isTick ? 440 : 360;

		oscillator.type = 'triangle';
		oscillator.frequency.setValueAtTime(startFreq, now);
		oscillator.frequency.exponentialRampToValueAtTime(endFreq, now + 0.032);

		volume.gain.setValueAtTime(0.0001, now);
		volume.gain.linearRampToValueAtTime(0.22, now + 0.003);
		volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

		oscillator.connect(volume);
		volume.connect(audioContext.destination);

		oscillator.start(now);
		oscillator.stop(now + 0.05);
		isTick = !isTick;
	}

	function scheduleTick() {
		var delay = 1000 - (Date.now() % 1000);

		tickTimer = window.setTimeout(function () {
			playTick();
			scheduleTick();
		}, delay);
	}

	function updateButton(isEnabled) {
		soundButton.classList.toggle('is-active', isEnabled);
		soundButton.setAttribute('aria-pressed', String(isEnabled));
		soundButton.setAttribute(
			'aria-label',
			isEnabled ? 'Disable clock ticking sound' : 'Enable clock ticking sound'
		);
		soundButton.innerHTML =
			'<i class="fa ' +
			(isEnabled ? 'fa-volume-up' : 'fa-volume-off') +
			'" aria-hidden="true"></i>';
	}

	soundButton.addEventListener('click', function () {
		if (!AudioContext) {
			soundButton.setAttribute('aria-label', 'Clock sound is not supported by this browser');
			soundButton.disabled = true;
			return;
		}

		if (tickTimer) {
			window.clearTimeout(tickTimer);
			tickTimer = null;
			audioContext.suspend();
			updateButton(false);
			return;
		}

		if (!audioContext) {
			audioContext = new AudioContext();
		}

		audioContext
			.resume()
			.then(function () {
				syncClock();
				playTick(); // Immediate audible feedback on click
				scheduleTick();
				updateButton(true);
			})
			.catch(function (error) {
				console.error('Unable to start the clock sound.', error);
				updateButton(false);
			});
	});
})();
