// Use the final asset URL chosen by Astro, including its deployment prefix.
for (const image of document.querySelectorAll('.sl-markdown-content img[alt]')) {
  if (!image.alt || image.closest('a, button')) continue;
  const link = document.createElement('a');
  link.className = 'preview-image';
  link.href = image.src;
  link.setAttribute('aria-label', document.documentElement.lang.startsWith('ja')
    ? '画像を拡大　' + image.alt
    : 'Enlarge image — ' + image.alt);
  image.replaceWith(link);
  link.append(image);
}
