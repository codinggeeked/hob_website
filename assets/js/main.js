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
		var botswanaTime = new Date(Date.now() + 2 * 60 * 60 * 1000);
		var hours = botswanaTime.getUTCHours();
		var minutes = botswanaTime.getUTCMinutes();
		var seconds = botswanaTime.getUTCSeconds();
		var fractionalSecond = botswanaTime.getUTCMilliseconds() / 1000;
		var secondOffset = seconds + fractionalSecond;
		var minuteOffset = minutes * 60 + secondOffset;
		var hourOffset = hours % 12 * 3600 + minuteOffset;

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
		var now = audioContext.currentTime;
		var oscillator = audioContext.createOscillator();
		var volume = audioContext.createGain();
		var frequency = isTick ? 1320 : 990;

		oscillator.type = 'sine';
		oscillator.frequency.setValueAtTime(frequency, now);
		volume.gain.setValueAtTime(0.0001, now);
		volume.gain.exponentialRampToValueAtTime(0.022, now + 0.006);
		volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
		oscillator.connect(volume);
		volume.connect(audioContext.destination);
		oscillator.start(now);
		oscillator.stop(now + 0.07);
		isTick = !isTick;
	}

	function scheduleTick() {
		var delay = 1000 - Date.now() % 1000;

		tickTimer = window.setTimeout(function () {
			playTick();
			scheduleTick();
		}, delay);
	}

	function updateButton(isEnabled) {
		soundButton.setAttribute('aria-pressed', String(isEnabled));
		soundButton.setAttribute(
			'aria-label',
			isEnabled ? 'Disable clock ticking sound' : 'Enable clock ticking sound'
		);
		soundButton.innerHTML = '<i class="fa ' +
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

		audioContext.resume().then(function () {
			scheduleTick();
			updateButton(true);
		}).catch(function (error) {
			console.error('Unable to start the clock sound.', error);
			updateButton(false);
		});
	});
})();
