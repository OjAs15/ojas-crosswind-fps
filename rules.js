export function damage(target, zone) {
  const raw = { head: 140, chest: 38, belly: 34, arm: 26, leg: 21, foot: 14 }[
    zone
  ];
  const absorbed = Math.min(
    target.armor,
    ["head", "chest", "belly"].includes(zone) ? Math.round(raw * 0.2) : 0,
  );
  target.armor -= absorbed;
  target.hp = Math.max(0, target.hp - raw + absorbed);
}
export function award(score, winner) {
  if (winner !== null) score[winner]++;
  return score.some((n) => n >= 16);
}
export function loadMag(g) {
  let n = Math.min(g.reserve, 30 - g.ammo);
  g.ammo += n;
  g.reserve -= n;
}
