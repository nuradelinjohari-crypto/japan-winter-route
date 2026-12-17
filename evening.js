const crane = document.querySelector('.evening-crane');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (crane) {
 let frame = 0;
 let listening = false;
 const draw = () => {
  frame = 0;
  const progress = Math.min(1, window.scrollY / 640);
  crane.style.setProperty('--crane-x', `${Math.round(-54 * progress)}px`);
  crane.style.setProperty('--crane-y', `${Math.round(-9 * progress)}px`);
 };
 const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
 const motion = () => {
  if (reduceMotion.matches) {
   if (frame) cancelAnimationFrame(frame);
   frame = 0;
   window.removeEventListener('scroll', queue);
   listening = false;
   crane.style.removeProperty('--crane-x');
   crane.style.removeProperty('--crane-y');
  } else if (!listening) {
   window.addEventListener('scroll', queue, {passive: true});
   listening = true;
   queue();
  }
 };
 if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', motion);
 else reduceMotion.addListener?.(motion);
 motion();
}
