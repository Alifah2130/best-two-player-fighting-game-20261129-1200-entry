// Ember Clash — staged scenes for the entry screenshots.
// ?shot=start|play|special|end poses the fight deterministically and
// freezes the loop, so a headless screenshot captures exactly the
// moment the judge should see. The game itself never calls this
// outside the shot query parameter.
import { ARENA } from './config.js';

function poseFighter(fighter, x, health, meter, state, moveName) {
  fighter.resetForRound(x);
  fighter.health = health;
  fighter.meter = meter;
  fighter.state = state;
  fighter.stateFrames = 0;
  if (moveName) {
    fighter.currentMove = moveName;
    fighter.stateFrames = 12;
  }
  fighter.applyPose(0);
}

export function stageShot(game, name) {
  const p1 = game.p1;
  const p2 = game.p2;
  if (name !== 'start') game.hud.hidePanel();
  game.state = 'fight';
  game.round = 1;
  game.hud.setRound(1);

  if (name === 'start') {
    // Title screen: keep the title panel up — it names the game, the
    // fighters and the controls — with both fighters posed behind it.
    game.state = 'title';
    poseFighter(p1, -2.5, ARENA.maxHealth, 0, 'idle', null);
    poseFighter(p2, 2.5, ARENA.maxHealth, 0, 'idle', null);
    game.hud.hideBanner();
    game.hud.setTimer(ARENA.roundTimeSeconds);
  } else if (name === 'play') {
    poseFighter(p1, -1.1, ARENA.maxHealth, 62, 'attack', 'heavy');
    poseFighter(p2, 0.6, 62, 40, 'hitstun', null);
    p2.stunFrames = 18;
    p2.stateFrames = 4;
    game.timeLeft = 47;
    game.effects.spawnSparks(0.1, 1.4, 26, true);
    game.effects.freeze();
    game.hud.showBanner('', '');
    game.hud.hideBanner();
    game.hud.setTimer(47);
  } else if (name === 'special') {
    poseFighter(p1, -2.2, ARENA.maxHealth, 12, 'attack', 'special');
    p1.stateFrames = 14;
    poseFighter(p2, 1.4, 38, 55, 'hitstun', null);
    p2.stunFrames = 24;
    p2.stateFrames = 6;
    game.timeLeft = 33;
    game.effects.spawnSparks(0.4, 1.3, 30, true);
    game.effects.spawnShockwave(1.4, 0);
    game.effects.freeze();
    game.hud.hideBanner();
    game.hud.setTimer(33);
  } else if (name === 'end') {
    game.state = 'roundEnd';
    poseFighter(p1, -1.6, 58, 74, 'win', null);
    poseFighter(p2, 1.2, 0, 20, 'ko', null);
    p2.group.rotation.z = -Math.PI / 2;
    p1.wins = 1;
    p2.wins = 0;
    game.timeLeft = 12;
    game.effects.spawnSparks(0.2, 1.2, 22, true);
    game.effects.freeze();
    game.hud.showBanner('K.O.!', 'Kestrel takes round 1');
    game.hud.setTimer(12);
  } else {
    return false;
  }
  game.syncHud();
  game.frozen = true;
  game.renderFrame();
  return true;
}
