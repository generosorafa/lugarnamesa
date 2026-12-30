export const FAST_RATE = 3;

function point(rect, layer) {
  return [rect.left + rect.width / 2 - layer.left, rect.top + rect.height / 2 - layer.top];
}

export async function flyCards(layer, flights, fast) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof layer.animate !== 'function') {
    const duration = flights[0]?.duration ? Math.round(flights[0].duration * .7) : 230;
    await new Promise(resolve => setTimeout(resolve, fast ? duration / FAST_RATE : duration));
    return;
  }

  const layerRect = layer.getBoundingClientRect();
  const animations = flights.map(({ from, to, face, delay = 0, offset = 0, duration = 470 }) => {
    const start = point(from, layerRect);
    const end = point(to, layerRect);
    const moving = document.createElement('span');
    moving.className = 'flying-card';
    moving.innerHTML = face || '<span class="travel-back">♣</span>';
    layer.append(moving);
    const transform = (x, y, angle, scale) => `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`;
    const motion = moving.animate([
      { transform: transform(start[0] + offset, start[1], -9, .76), opacity: 0 },
      { opacity: 1, offset: .16 },
      { transform: transform((start[0] + end[0]) / 2 + offset, (start[1] + end[1]) / 2 - 20, 7, 1), opacity: 1, offset: .5 },
      { transform: transform(end[0] + offset, end[1], 0, .74), opacity: 0 },
    ], { duration, delay, fill: 'both', easing: 'ease-in-out' });
    if (fast) motion.updatePlaybackRate(FAST_RATE);
    return motion.finished.catch(() => {}).finally(() => moving.remove());
  });
  await Promise.all(animations);
}
