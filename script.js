const API_KEY = "123ac78c51057400ef00af59c2e9ee89";
const API_URL = "https://api.themoviedb.org/3/movie/now_playing";
const POSTER_BASE_URL = "https://image.tmdb.org/t/p/w500";
const STAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23e50914'%3E%3Cpath d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'/%3E%3C/svg%3E";

const moviesGrid = document.getElementById("moviesGrid");
const errorEl = document.getElementById("error");
const errorMessage = document.getElementById("errorMessage");
const retryBtn = document.getElementById("retryBtn");
const movieCount = document.getElementById("movieCount");
const header = document.querySelector(".header");

function formatReleaseDate(dateString) {
  if (!dateString) return "개봉일 미정";

  const date = new Date(dateString);
  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatVoteAverage(rating) {
  if (rating == null || rating === 0) return "-";
  return rating.toFixed(1);
}

function createMovieMetaHtml(movie) {
  const date = formatReleaseDate(movie.release_date);
  const rating = formatVoteAverage(movie.vote_average);

  return `
    <p class="movie-card__meta">
      <span class="movie-card__date">${escapeHtml(date)}</span>
      <span class="movie-card__rating">
        <img class="movie-card__star" src="${STAR_ICON}" alt="평점">
        <span>${rating}</span>
      </span>
    </p>
  `;
}

function createMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie-card";

  const posterWrap = document.createElement("div");
  posterWrap.className = "movie-card__poster-wrap";

  if (movie.poster_path) {
    const img = document.createElement("img");
    img.className = "movie-card__poster";
    img.src = `${POSTER_BASE_URL}${movie.poster_path}`;
    img.alt = `${movie.title} 포스터`;
    img.loading = "lazy";
    img.onerror = () => {
      img.replaceWith(createPlaceholder(movie.title));
    };
    posterWrap.appendChild(img);
  } else {
    posterWrap.appendChild(createPlaceholder(movie.title));
  }

  const overlay = document.createElement("div");
  overlay.className = "movie-card__overlay";
  overlay.innerHTML = `
    <h4 class="movie-card__title">${escapeHtml(movie.title)}</h4>
    ${createMovieMetaHtml(movie)}
  `;
  posterWrap.appendChild(overlay);

  const info = document.createElement("div");
  info.className = "movie-card__info";
  info.innerHTML = `
    <h4 class="movie-card__title">${escapeHtml(movie.title)}</h4>
    ${createMovieMetaHtml(movie)}
  `;

  card.appendChild(posterWrap);
  card.appendChild(info);

  return card;
}

function createPlaceholder(title) {
  const div = document.createElement("div");
  div.className = "movie-card__poster movie-card__poster--placeholder";
  div.textContent = title;
  return div;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showLoading() {
  errorEl.hidden = true;
  moviesGrid.innerHTML = "";
  movieCount.textContent = "";
}

function showError(message) {
  errorEl.hidden = false;
  moviesGrid.innerHTML = "";
  movieCount.textContent = "";
  errorMessage.textContent = message;
}

function showMovies(movies) {
  errorEl.hidden = true;
  moviesGrid.innerHTML = "";

  movieCount.textContent = `${movies.length}편`;

  movies.forEach((movie) => {
    moviesGrid.appendChild(createMovieCard(movie));
  });
}

const ALLOWED_LANGUAGES = ["ko", "en"];

function isAllowedMovie(movie) {
  return ALLOWED_LANGUAGES.includes(movie.original_language);
}

function hasVoteAverage(movie) {
  return movie.vote_average != null && movie.vote_average > 0;
}

async function fetchNowPlayingMovies() {
  showLoading();

  const movies = [];

  try {
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const url = `${API_URL}?api_key=${API_KEY}&language=ko-KR&region=KR&page=${page}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`API 요청 실패 (${response.status})`);
      }

      const data = await response.json();
      totalPages = data.total_pages;

      const filtered = (data.results || []).filter(
        (movie) => isAllowedMovie(movie) && hasVoteAverage(movie)
      );
      movies.push(...filtered);
      page++;
    }

    if (movies.length === 0) {
      showError("평점이 있는 한국·미국 영화가 없습니다.");
      return;
    }

    showMovies(movies);
  } catch (err) {
    showError(`영화 정보를 불러오지 못했습니다. ${err.message}`);
  }
}

retryBtn.addEventListener("click", fetchNowPlayingMovies);

window.addEventListener("scroll", () => {
  header.classList.toggle("header--scrolled", window.scrollY > 50);
});

fetchNowPlayingMovies();
