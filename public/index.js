document.addEventListener('DOMContentLoaded', () => {
  const yearSpan = document.getElementById('year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }
});

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const authButtons = document.querySelector('.auth-buttons');

menuToggle.addEventListener('click', () => {
  if (nav) nav.classList.toggle('active');
  if (authButtons) authButtons.classList.toggle('active');
  menuToggle.classList.toggle('open');
});


const navLinks = document.querySelectorAll('nav a[href^="#"]');
navLinks.forEach(link => {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }


    if (nav.classList.contains('active')) {
      nav.classList.remove('active');
      authButtons.classList.remove('active');
      menuToggle.classList.remove('open');
    }
  });
});


const createShootingStar = () => {
  const star = document.createElement('div');
  star.classList.add('shooting-star');
  star.style.top = `${Math.random() * 80}%`;
  star.style.left = `-100px`;
  star.style.animationDelay = `${Math.random() * 5}s`;
  document.body.appendChild(star);


  star.addEventListener('animationend', () => star.remove());
};


setInterval(createShootingStar, 2000);
