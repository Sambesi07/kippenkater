/** Malt ein Fellknäuel. Jede Saat ergibt ein anderes. */
export function maleKnaeuel(saat = 7) {
  const c = Object.assign(document.createElement('canvas'), { width: 160, height: 160 }), x = c.getContext('2d'); let s = saat; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.translate(80, 80); x.lineCap = 'round';
  x.strokeStyle = '#0c0a0a'; for (let i = 0; i < 46; i++) { const a = r() * 6.3, d = 50 + r() * 6, k = .5 + r() * .5; x.lineWidth = 2 + r() * 2.5; x.beginPath(); x.arc(0, 0, d, a, a + k); x.lineTo(Math.cos(a + k + .15) * (d + 13 * r() + 3), Math.sin(a + k + .15) * (d + 13 * r() + 3)); x.stroke(); }
  const g = x.createRadialGradient(-18, -22, 6, 0, 0, 58); g.addColorStop(0, '#5a504b'); g.addColorStop(.55, '#352f2d'); g.addColorStop(1, '#181414'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 53, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(0, 0, 54, 0, 7); x.clip();
  for (let i = 0; i < 90; i++) { x.strokeStyle = ['#0f0c0c', '#1d1918', '#6b5f58', '#7d6f65', '#2a2422'][i % 5]; x.lineWidth = 1.4 + r() * 2.2; x.beginPath(); const cx = (r() - .5) * 70, cy = (r() - .5) * 70, a = r() * 6.3; x.ellipse(cx, cy, 14 + r() * 36, 8 + r() * 22, a, r() * 6, r() * 6 + 1.6); x.stroke(); }
  x.restore(); return c;
}
