// Copy buttons. Falls back to selecting the text when the browser refuses clipboard access.
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-copy]'); if (!button) return;
  const source = document.getElementById(button.dataset.copy); const status = document.querySelector('.status'); const label = button.dataset.label ??= button.textContent;
  const say = (short, long) => { button.textContent = short; if (status) status.textContent = long; setTimeout(() => { button.textContent = label; if (status) status.textContent = ''; }, 2500); };
  try { await navigator.clipboard.writeText(source.textContent); say('Copied', 'Copied to the clipboard.'); } catch {
    source.closest('details')?.setAttribute('open', ''); source.scrollIntoView({ block: 'center' }); getSelection().selectAllChildren(source); say('Press Ctrl+C', 'The text is selected. Press Ctrl+C or Cmd+C to copy it.');
  }
});
