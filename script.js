const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
const closeMenu = () => {
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-label', 'Open navigation menu');
  navLinks.classList.remove('open');
};
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  navLinks.classList.toggle('open', open);
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.getElementById('year').textContent = new Date().getFullYear();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('visible'));
}

const sections = [...document.querySelectorAll('main section[id]')];
const links = [...document.querySelectorAll('.nav-links a:not(.nav-cta)')];
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach(section => sectionObserver.observe(section));
}

// Reviews + Supabase setup
const SUPABASE_URL = 'https://zfdihrdttnyjzxqutfkq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_KGC_eIsEkrQh2RtsdqjBqA_XBF9LYd0';
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let selectedRating = 0;
const stars = document.querySelectorAll('#starPicker button');
const reviewForm = document.getElementById('reviewForm');
const reviewStatus = document.getElementById('reviewStatus');
const reviewList = document.getElementById('reviewList');
const averageRatingEl = document.getElementById('averageRating');
const reviewCountEl = document.getElementById('reviewCount');

const escapeHtml = (str = '') => String(str).replace(/[&<>"']/g, m => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[m]));

const isSafeUrl = (url = '') => /^https?:\/\//i.test(url.trim());

stars.forEach(btn => {
  btn.addEventListener('click', () => {
    selectedRating = Number(btn.dataset.star);
    stars.forEach(s => s.classList.toggle('active', Number(s.dataset.star) <= selectedRating));
  });
});

async function loadReviews() {
  if (!sb) {
    reviewStatus.textContent = 'Supabase library could not load.';
    return;
  }
  const { data, error } = await sb
    .from('reviews')
    .select('name, photo_url, rating, comment, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    reviewStatus.textContent = `Could not load reviews: ${error.message}`;
    return;
  }

  const rows = data || [];
  const count = rows.length;
  const avg = count
    ? (rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count).toFixed(1)
    : '0.0';

  averageRatingEl.textContent = avg;
  reviewCountEl.textContent = String(count);

  reviewList.innerHTML = rows.map(r => {
    const ratingNum = Math.max(0, Math.min(5, Number(r.rating || 0)));
    const avatar = isSafeUrl(r.photo_url)
      ? `<img class="review-avatar" src="${escapeHtml(r.photo_url)}" alt="${escapeHtml(r.name)}">`
      : '';
    return `
      <article class="review-card glass">
        <div class="review-meta">
          <div class="review-author">
            ${avatar}
            <strong>${escapeHtml(r.name)}</strong>
          </div>
          <span class="review-stars" aria-label="${ratingNum} out of 5 stars">${'★'.repeat(ratingNum)}${'☆'.repeat(5 - ratingNum)}</span>
        </div>
        <p>${escapeHtml(r.comment)}</p>
      </article>
    `;
  }).join('');
}

reviewForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (!sb) {
    reviewStatus.textContent = 'Supabase library could not load.';
    return;
  }
  if (!selectedRating) {
    reviewStatus.textContent = 'Please select a star rating first.';
    return;
  }

  const photoInput = document.getElementById('reviewPhoto').value.trim();
  const payload = {
    name: document.getElementById('reviewName').value.trim(),
    photo_url: isSafeUrl(photoInput) ? photoInput : null,
    rating: selectedRating,
    comment: document.getElementById('reviewComment').value.trim()
  };

  const { error } = await sb.from('reviews').insert([payload]);
  if (error) {
    reviewStatus.textContent = `Could not submit review: ${error.message}`;
    return;
  }

  reviewForm.reset();
  selectedRating = 0;
  stars.forEach(s => s.classList.remove('active'));
  reviewStatus.textContent = 'Thank you! Your review has been submitted.';
  loadReviews();
});

loadReviews();

