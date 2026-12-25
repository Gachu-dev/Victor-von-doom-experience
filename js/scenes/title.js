// Click ENTER (or press the Enter key) to start. A's artwork can go behind .title later.
export default function title() {
  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.className = 'title';
    box.innerHTML = '<h1>DOOMSDAY</h1><button type="button">ENTER</button>';
    (document.getElementById('layer-ui') || document.body).append(box);
    const button = box.querySelector('button');
    button.addEventListener('click', () => {
      box.classList.add('leaving');
      setTimeout(() => {
        box.remove();
        resolve(true);
      }, 1600);
    }, { once: true });
    button.focus();
  });
}
