document.addEventListener('DOMContentLoaded', () => {
	// set year in footer
	const yearEl = document.getElementById('year');
	if (yearEl) yearEl.textContent = new Date().getFullYear();

	// handle buy buttons (elements with .buy-now or links to m.me)
	const buySelectors = '.buy-now, a[href*="m.me"]';
	document.querySelectorAll(buySelectors).forEach(btn => {
		btn.addEventListener('click', (e) => {
			// allow normal middle-click / ctrl-click to open new tab
			if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
			e.preventDefault();
			const url = btn.getAttribute('href');
			if (!url) return;
			window.open(url, '_blank', 'noopener,noreferrer');
			// lightweight logging for debug
			console.log('Buy click:', btn.dataset.package || url);
		});
	});

	// mobile nav toggle
	const navToggle = document.getElementById('nav-toggle');
	const header = document.querySelector('.site-header');
	if (navToggle && header) {
		navToggle.addEventListener('click', () => {
			const isOpen = header.classList.toggle('open');
			navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
		});
		// close nav when a link is clicked
		document.querySelectorAll('.nav-list a').forEach(a => {
			a.addEventListener('click', () => {
				if (header.classList.contains('open')) {
					header.classList.remove('open');
					navToggle.setAttribute('aria-expanded', 'false');
				}
			});
		});
	}

	// theme toggle (persist)
	const themeBtn = document.querySelector('.theme-toggle');
	const body = document.body;
	const saved = localStorage.getItem('theme');
	// initialize: saved preference -> otherwise use system preference
	if (saved) {
		const isDark = saved === 'dark';
		body.classList.toggle('dark', isDark);
		body.classList.toggle('light', !isDark);
		if (themeBtn) {
			themeBtn.textContent = isDark ? '☀️' : '🌙';
			themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
		}
	} else {
		const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
		body.classList.toggle('dark', prefersDark);
		body.classList.toggle('light', !prefersDark);
		if (themeBtn) {
			themeBtn.textContent = prefersDark ? '☀️' : '🌙';
			themeBtn.setAttribute('aria-pressed', prefersDark ? 'true' : 'false');
		}
	}
	if (themeBtn) {
		themeBtn.addEventListener('click', () => {
			const isDark = body.classList.toggle('dark');
			body.classList.toggle('light', !isDark);
			themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
			localStorage.setItem('theme', isDark ? 'dark' : 'light');
			themeBtn.textContent = isDark ? '☀️' : '🌙';
		});
	}
});




// Zoom config: ضع الرابط ووقت البدء (HH:mm أو ISO) ومدة الميتينج بالدقائق (اختياري)
// تمّت إضافة preStartMinutes (الدقائق قبل البداية التي يُفعل عندها الزر)
const zoomConfig = {
  link: '',
  start: '', // مثال: '15:00:00' أو '2025-12-20T15:00:00'    وقت بدايه الميتينج
  duration: 40,      // مدة الميتينج بالدقائق (اختياري)
  preStartMinutes: 5 // الزر يتفعل قبل البداية بخمس دقايق
};








const zoomAction = document.getElementById('zoom-action');
const zoomNote = document.getElementById('zoom-note');
const zoomSchedule = document.getElementById('zoom-schedule');

function fmtAr(date) {
  return date.toLocaleString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function formatCountdown(ms) {
  if (ms <= 0) return 'بقي 0 ثانية';
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `بقي ${days} يوم ${hours} ساعة ${minutes} دقيقة`;
  if (hours > 0) return `بقي ${hours} ساعة ${minutes} دقيقة ${seconds} ثانية`;
  if (minutes > 0) return `بقي ${minutes} دقيقة ${seconds} ثانية`;
  return `بقي ${seconds} ثانية`;
}

function parseDateOrTime(s) {
  if (!s) return null;
  // time only "HH:mm" or "HH:mm:ss"
  const t = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (t) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(t[1]), Number(t[2]), Number(t[3] || 0));
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

const urlParams = new URLSearchParams(location.search);
const forceZoom = urlParams.get('zoom') === 'on';
console.log('zoomConfig:', zoomConfig, 'forceZoom:', forceZoom);

if (!zoomAction || !zoomNote || !zoomSchedule) {
  console.warn('Zoom elements not found in DOM — skipping zoom logic.');
} else {
  const clearedKey = 'zoomCleared';
  function isCleared() { return localStorage.getItem(clearedKey) === '1'; }
  function setCleared(v = true) { localStorage.setItem(clearedKey, v ? '1' : '0'); }

  function updateZoomState() {
    const now = new Date();
    const start = parseDateOrTime(zoomConfig.start);
    const duration = Number(zoomConfig.duration) || 0;
    const end = (start && duration) ? new Date(start.getTime() + duration * 60000) : null;
    const preStart = start ? new Date(start.getTime() - (Number(zoomConfig.preStartMinutes) || 0) * 60000) : null;

    // إذا انتهت الجلسة بعد مدة، نعلمها كممسوحة
    if (end && now > end) setCleared(true);

    const effectiveLink = (forceZoom || (!isCleared() && zoomConfig.link && /^https?:\/\//i.test(zoomConfig.link))) ? zoomConfig.link : '';

    if (start) {
      if (preStart && now < preStart) {
        // قبل نافذة التفعيل (أبعد من preStart)
        const diff = start - now;
        zoomAction.href = '#';
        zoomAction.classList.add('disabled');
        zoomAction.setAttribute('aria-disabled', 'true');
        zoomNote.textContent = formatCountdown(diff) + ' حتى بدء الجلسة';
        zoomSchedule.textContent = 'تبدأ: ' + fmtAr(start);
      } else if (now >= (preStart || start) && now < start) {
        // داخل نافذة قبل البداية (الزر مصفح هنا إذا فيه رابط)
        const diff = start - now;
        if (effectiveLink) {
          zoomAction.href = effectiveLink;
          zoomAction.classList.remove('disabled');
          zoomAction.setAttribute('aria-disabled', 'false');
          zoomNote.textContent = 'الزر مفعل — ' + formatCountdown(diff) + ' حتى بدء الجلسة';
          zoomSchedule.textContent = 'تبدأ: ' + fmtAr(start);
        } else {
          zoomAction.href = '#';
          zoomAction.classList.add('disabled');
          zoomNote.textContent = 'سيبدأ الاجتماع بعد ' + formatCountdown(diff) + ' لكن لا يوجد رابط';
          zoomSchedule.textContent = 'تبدأ: ' + fmtAr(start);
        }
      } else if (!end || (now >= start && now <= end)) {
        // الميتينج جارية الآن
        if (effectiveLink) {
          zoomAction.href = effectiveLink;
          zoomAction.classList.remove('disabled');
          zoomAction.setAttribute('aria-disabled', 'false');
          if (end) {
            const left = end - now;
            zoomNote.textContent = 'الجلسة جارية — ' + formatCountdown(left) + ' حتى النهاية';
            zoomSchedule.textContent = 'تنتهي: ' + fmtAr(end);
          } else {
            zoomNote.textContent = 'الجلسة جارية الآن — اضغط للانضمام';
            zoomSchedule.textContent = '';
          }
        } else {
          zoomAction.href = '#';
          zoomAction.classList.add('disabled');
          zoomNote.textContent = isCleared() ? 'انتهت الجلسة مسبقًا' : 'رابط الاجتماع غير موجود';
          zoomSchedule.textContent = end ? ('تنتهي: ' + fmtAr(end)) : '';
        }
      } else { // بعد النهاية
        setCleared(true);
        zoomAction.href = '#';
        zoomAction.classList.add('disabled');
        zoomAction.setAttribute('aria-disabled', 'true');
        zoomNote.textContent = 'انتهت الجلسة';
        zoomSchedule.textContent = '';
      }
    } else {
      // بدون وقت بداية محدد، سلوك سابق
      if (effectiveLink) {
        zoomAction.href = effectiveLink;
        zoomAction.classList.remove('disabled');
        zoomNote.textContent = 'اضغط للانضمام إلى الجلسة';
      } else {
        zoomAction.href = '#';
        zoomAction.classList.add('disabled');
        zoomNote.textContent = 'الزوم غير متاح الآن';
      }
      zoomSchedule.textContent = '';
    }
  }

  // --- New: input hookup + الدالة dat() لحفظ/تعيين تاريخ الجلسة ---
  function toInputValue(d) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const zoomInput = document.getElementById('zoom-datetime');
  const storageKey = 'zoomStart';

  if (zoomInput) {
    // load saved value (localStorage) أو القيمة الافتراضية من zoomConfig
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      zoomConfig.start = saved;
      zoomInput.value = saved;
    } else if (zoomConfig.start) {
      const parsed = parseDateOrTime(zoomConfig.start);
      if (parsed) zoomInput.value = toInputValue(parsed);
    }

    // عند تغيير المستخدم للحقل نحدث config ونخزن
    zoomInput.addEventListener('change', () => {
      const v = zoomInput.value; // 'YYYY-MM-DDTHH:MM'
      if (v) {
        zoomConfig.start = v;
        localStorage.setItem(storageKey, v);
        setCleared(false);
        updateZoomState();
      }
    });
  }

  // dat(date?) — تضع تاريخ الجلسة في الحقل و تحفظه. 
  // استدعاء: dat() => الآن ؛ dat('2025-12-20T15:00') => قيمة محددة
  function dat(d) {
    let dt;
    if (!d) dt = new Date();
    else if (d instanceof Date) dt = d;
    else dt = new Date(d);
    if (isNaN(dt.getTime())) {
      console.warn('dat: invalid date', d);
      return null;
    }
    const v = toInputValue(dt);
    if (zoomInput) zoomInput.value = v;
    zoomConfig.start = v;
    localStorage.setItem(storageKey, v);
    setCleared(false);
    updateZoomState();
    return v;
  }
  window.dat = dat;
  // --- end new ---
  
  updateZoomState();
  setInterval(updateZoomState, 1000);

  zoomAction.addEventListener('click', (e) => {
    if (zoomAction.classList.contains('disabled')) e.preventDefault();
  });

  window.updateZoomState = updateZoomState;
}

/* Video cards (static) — فتح الفيديو داخل المودال عند الضغط */
(function () {
  const grid = document.querySelector('.videos-grid');
  const modal = document.getElementById('video-modal');
  const modalVideo = document.getElementById('modal-video');
  const modalClose = modal.querySelector('.modal-close');
  if (!grid || !modal || !modalVideo) return;

  function openModal(src) {
    modalVideo.src = src;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modalVideo.play().catch(()=>{});
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
  }

  // delegation: استقبل ضغطات على روابط .video-thumb
  grid.addEventListener('click', (e) => {
    const a = e.target.closest('.video-thumb');
    if (!a) return;
    e.preventDefault();
    const src = a.getAttribute('href') || a.dataset.src;
    if (!src) return;
    openModal(src);
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
})();






document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('.videos-grid');
  const leftBtn = document.querySelector('.video-nav.left');
  const rightBtn = document.querySelector('.video-nav.right');
  if (!grid) return;

  const videos = grid.querySelectorAll('.video-card');
  const videoCount = videos.length;
  const visibleCount = 3; // عرض 3 فيديوهات
  let currentIndex = 0;

  // إظهار/إخفاء الأسهم بناءً على عدد الفيديوهات
  if (videoCount <= visibleCount) {
    if (leftBtn) leftBtn.style.display = 'none';
    if (rightBtn) rightBtn.style.display = 'none';
  }

  // تفعيل نمط Carousel مع 3 فيديوهات
  grid.classList.add('carousel-mode');
  
  function updateCarousel() {
    videos.forEach((video, index) => {
      if (index >= currentIndex && index < currentIndex + visibleCount) {
        video.style.display = 'block';
      } else {
        video.style.display = 'none';
      }
    });

    // تحديث حالة الأسهم
    if (leftBtn) leftBtn.disabled = currentIndex === 0;
    if (rightBtn) rightBtn.disabled = currentIndex + visibleCount >= videoCount;
  }

  function navigate(dir) {
    const maxIndex = videoCount - visibleCount;
    const newIndex = currentIndex + dir;
    if (newIndex >= 0 && newIndex <= maxIndex) {
      currentIndex = newIndex;
      updateCarousel();
    }
  }

  if (leftBtn) leftBtn.addEventListener('click', () => navigate(-1));
  if (rightBtn) rightBtn.addEventListener('click', () => navigate(1));

  // تهيئة أول عرض
  updateCarousel();

  // Video modal
  const modal = document.getElementById('video-modal');
  const modalVideo = document.getElementById('modal-video');
  const modalClose = modal.querySelector('.modal-close');

  function openModal(src) {
    modalVideo.src = src;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modalVideo.play().catch(()=>{});
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
  }

  grid.addEventListener('click', e => {
    const btn = e.target.closest('.video-thumb');
    if (!btn) return;
    e.preventDefault();
    openModal(btn.dataset.src);
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if(e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closeModal(); });
});

// ===== Facebook Testimonials Integration =====
(function() {
    const FACEBOOK_CONFIG = {
        pageId: '61578648987508',
        accessToken: 'YOUR_PAGE_ACCESS_TOKEN_HERE',
        apiVersion: 'v21.0',
        limit: 3
    };

    const FALLBACK_TESTIMONIALS = [
        {
            reviewer: { name: 'أحمد محمد', picture: { data: { url: 'https://via.placeholder.com/80?text=Ahmed' } } },
            review_text: 'كورس ممتاز جداً! تعلمت الكثير من الأساسيات حتى الاحتراف. المحاضر شرح واضح والمشاريع مفيدة جداً.',
            rating: 5
        },
        {
            reviewer: { name: 'سارة علي', picture: { data: { url: 'https://via.placeholder.com/80?text=Sara' } } },
            review_text: 'المحاضر شرحه واضح والمشاريع العملية مفيدة جداً. استفدت كثيراً من الكورس.',
            rating: 5
        },
        {
            reviewer: { name: 'محمود حسن', picture: { data: { url: 'https://via.placeholder.com/80?text=Mahmoud' } } },
            review_text: 'استفدت كثيراً وبدأت أبيع موديلاتي على المواقع! كورس يستحق بصراحة.',
            rating: 5
        }
    ];

    const loadingEl = document.getElementById('testimonials-loading');
    const errorEl = document.getElementById('testimonials-error');
    const gridEl = document.getElementById('testimonials-grid');
    const ctaEl = document.querySelector('.testimonials-cta');

    async function fetchTestimonials() {
        try {
            const url = `https://graph.facebook.com/${FACEBOOK_CONFIG.apiVersion}/${FACEBOOK_CONFIG.pageId}/ratings?access_token=${FACEBOOK_CONFIG.accessToken}&fields=reviewer{name,picture},review_text,rating,created_time&limit=10`;
            
            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to fetch testimonials');
            
            const data = await response.json();
            
            if (!data.data || data.data.length === 0) {
                throw new Error('No testimonials found');
            }

            return data.data;
        } catch (error) {
            console.error('Error fetching testimonials:', error);
            throw error;
        }
    }

    function createTestimonialCard(testimonial) {
        const card = document.createElement('div');
        card.className = 'testimonial-card';
        
        const reviewerName = testimonial.reviewer?.name || 'طالب';
        const reviewerPicture = testimonial.reviewer?.picture?.data?.url || 'https://via.placeholder.com/80';
        const reviewText = testimonial.review_text || 'تجربة رائعة!';
        const rating = testimonial.rating || 5;

        card.innerHTML = `
            <div class="testimonial-header">
                <img src="${reviewerPicture}" alt="${reviewerName}" class="testimonial-avatar">
                <div class="testimonial-info">
                    <h3 class="testimonial-name">${reviewerName}</h3>
                    <div class="testimonial-rating">${'⭐'.repeat(rating)}</div>
                </div>
            </div>
            <p class="testimonial-text">${reviewText}</p>
        `;
        
        return card;
    }

    function renderTestimonials(testimonials) {
        const displayTestimonials = testimonials.slice(0, FACEBOOK_CONFIG.limit);
        
        gridEl.innerHTML = '';
        displayTestimonials.forEach(testimonial => {
            gridEl.appendChild(createTestimonialCard(testimonial));
        });

        loadingEl.style.display = 'none';
        gridEl.style.display = 'grid';
        
        if (testimonials.length > FACEBOOK_CONFIG.limit) {
            ctaEl.style.display = 'block';
        }
    }

    function showError() {
        console.warn('Using fallback testimonials');
        renderTestimonials(FALLBACK_TESTIMONIALS);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        try {
            const testimonials = await fetchTestimonials();
            renderTestimonials(testimonials);
        } catch (error) {
            showError();
        }
    });
})();

