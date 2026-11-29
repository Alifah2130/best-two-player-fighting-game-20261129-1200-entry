// Ember Clash — the DOM heads-up display: health, meter, timer, pips,
// centre banner and the title / match-end panel. The 3D scene never
// draws text; the HUD is plain DOM so it stays crisp in screenshots.
export class Hud {
  constructor() {
    this.hp = [document.getElementById('hp1'), document.getElementById('hp2')];
    this.ghost = [document.getElementById('ghost1'), document.getElementById('ghost2')];
    this.meter = [document.getElementById('meter1'), document.getElementById('meter2')];
    this.pips = [document.getElementById('pips1'), document.getElementById('pips2')];
    this.clock = document.getElementById('clock');
    this.roundLabel = document.getElementById('roundLabel');
    this.banner = document.getElementById('banner');
    this.bannerBig = document.getElementById('bannerBig');
    this.bannerSub = document.getElementById('bannerSub');
    this.panel = document.getElementById('panel');
    this.panelCard = this.panel.querySelector('.card');
    this.status = document.getElementById('status');
    this.muteButton = document.getElementById('mute');
    this.onStart = null;
    this.onRematch = null;
    document.getElementById('startBtn').addEventListener('click', () => {
      if (this.onStart) this.onStart();
    });
  }

  setHealth(side, fraction) {
    const pct = `${Math.max(0, Math.min(100, fraction * 100))}%`;
    this.hp[side].style.width = pct;
    this.ghost[side].style.width = pct;
  }

  setMeter(side, fraction) {
    this.meter[side].style.width = `${Math.max(0, Math.min(100, fraction * 100))}%`;
  }

  setWins(side, wins) {
    this.pips[side].textContent = '●'.repeat(wins) + '○'.repeat(Math.max(0, 2 - wins));
  }

  setTimer(seconds) {
    this.clock.textContent = String(Math.max(0, Math.ceil(seconds)));
  }

  setRound(round) {
    this.roundLabel.textContent = `ROUND ${round}`;
  }

  showBanner(big, sub) {
    this.bannerBig.textContent = big;
    this.bannerSub.textContent = sub || '';
    this.banner.classList.remove('hidden');
    this.status.textContent = `${big} ${sub || ''}`;
  }

  hideBanner() {
    this.banner.classList.add('hidden');
  }

  showPanel(html) {
    this.panelCard.innerHTML = html;
    const button = this.panelCard.querySelector('button');
    if (button) {
      button.addEventListener('click', () => {
        if (this.onRematch) this.onRematch();
      });
    }
    this.panel.classList.remove('hidden');
  }

  hidePanel() {
    this.panel.classList.add('hidden');
  }

  setMuteLabel(muted) {
    this.muteButton.textContent = muted ? 'Sound: off' : 'Sound: on';
  }
}
