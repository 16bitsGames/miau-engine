const about = document.getElementById('engine-about');
for (const button of document.querySelectorAll('[data-about]')) {
  button.onclick = () => {
    document.getElementById('about-version').textContent = document.getElementById('release-news').dataset.version;
    about.showModal();
  };
}
