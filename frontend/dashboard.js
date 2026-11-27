const API_BASE = 'http://localhost:3000/api';
const token = localStorage.getItem('token');
const role = localStorage.getItem('role');
const name = localStorage.getItem('name');

// --- Theme (dark default, light optional, remembered) ---
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
}


// --- Scroll reveal ---
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach(el => observer.observe(el));

// Redirect to login if not authenticated
if (!token) {
  window.location.href = 'index.html';
}

// --- Greeting logic ---
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
document.getElementById('greeting-text').textContent = getGreeting() + ',';
document.getElementById('welcome-heading').textContent = name || 'Welcome back';
document.getElementById('profile-btn').textContent = (name || 'U').charAt(0).toUpperCase();

// --- Show/hide nav links based on role ---
if (role === 'staff') {
  document.querySelectorAll('.user-only').forEach(el => el.style.display = 'none');
} else {
  document.querySelectorAll('.staff-only').forEach(el => el.style.display = 'none');
}

// --- Hamburger / sidebar drawer ---
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-overlay');
const hamburgerBtn = document.getElementById('hamburger-btn');

hamburgerBtn.addEventListener('click', () => {
  sidebar.classList.add('open');
  overlay.classList.add('visible');
});

overlay.addEventListener('click', () => {
  sidebar.classList.remove('open');
  overlay.classList.remove('visible');
});

// --- Sidebar nav: switch views ---
document.querySelectorAll('.nav-link[data-view]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(link.dataset.view).classList.add('active');

    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');

    window.scrollTo(0, 0);
    sidebar.classList.remove('open');
    overlay.classList.remove('visible');

    // re-trigger reveal for the newly shown view
    document.querySelectorAll(`#${link.dataset.view} .reveal`).forEach(el => observer.observe(el));
    if (link.dataset.view === 'view-manage-users') loadUsers();
    if (link.dataset.view === 'view-catalog') loadBooks();
        if (link.dataset.view === 'view-issue') { loadPendingFines(); loadActiveLoans(); loadTransactions(); }
  });
});

// --- Logout ---
document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.clear();
  window.location.href = 'index.html';
});

// --- Manage profile (self, staff or user) ---
document.getElementById('manage-profile-btn').addEventListener('click', async () => {
  try {
    const endpoint = role === 'staff' ? '/staff/me' : '/users/me';
    const res = await fetch(API_BASE + endpoint, {
      headers: { Authorization: 'Bearer ' + token }
    });
    const profile = await res.json();
    document.getElementById('profile-name').value = profile.name || '';
    document.getElementById('profile-email').value = profile.email || '';
    document.getElementById('profile-password').value = '';
    document.getElementById('manage-profile-modal').classList.add('visible');
  } catch (err) {
    console.error('Failed to load profile', err);
  }
});

document.getElementById('cancel-manage-profile').addEventListener('click', () => {
  document.getElementById('manage-profile-modal').classList.remove('visible');
});

document.getElementById('save-manage-profile').addEventListener('click', async () => {
  const newPassword = document.getElementById('profile-password').value;

  if (!newPassword) {
    alert('Enter a new password to change it, or click Cancel.');
    return;
  }

  if (!confirm('Change your password now? You will need the new password next time you sign in.')) {
    return;
  }

  const body = {
    name: document.getElementById('profile-name').value,
    email: document.getElementById('profile-email').value,
    password: newPassword
  };

  try {
    const endpoint = role === 'staff' ? '/staff/me' : `/users/${JSON.parse(atob(token.split('.')[1])).id}`;
    const res = await fetch(API_BASE + endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Failed to update password');
      return;
    }
    document.getElementById('profile-password').value = '';
    document.getElementById('manage-profile-modal').classList.remove('visible');
    alert('Password updated successfully.');
  } catch (err) {
    console.error('Failed to save profile', err);
  }
});

const viewMyHistoryBtn = document.getElementById('view-my-history-btn');
if (viewMyHistoryBtn) {
  if (role === 'staff') viewMyHistoryBtn.style.display = 'none';
  viewMyHistoryBtn.addEventListener('click', () => {
    const myId = JSON.parse(atob(token.split('.')[1])).id;
    document.getElementById('manage-profile-modal').classList.remove('visible');
    openUserHistory(myId, name || 'You');
  });
}

// --- Fetch and render books (catalog, with search + sort) ---
let allCatalogBooks = [];

async function loadBooks() {
  try {
    const res = await fetch(API_BASE + '/books');
    allCatalogBooks = await res.json();
    renderCatalogBooks();
  } catch (err) {
    console.error('Failed to load books', err);
  }
}

function renderCatalogBooks() {
  const grid = document.getElementById('books-grid');
  if (!grid) return;

  const searchInput = document.getElementById('catalog-search');
  const sortSelect = document.getElementById('catalog-sort');
  const q = searchInput ? searchInput.value.toLowerCase() : '';
  const sortValue = sortSelect ? sortSelect.value : 'title-asc';

  let books = allCatalogBooks.filter(b =>
    b.title.toLowerCase().includes(q) || (b.genre || '').toLowerCase().includes(q)
  );

  if (sortValue === 'title-asc') books.sort((a, b) => a.title.localeCompare(b.title));
  if (sortValue === 'title-desc') books.sort((a, b) => b.title.localeCompare(a.title));
  if (sortValue === 'year-desc') books.sort((a, b) => (b.year_published || 0) - (a.year_published || 0));
  if (sortValue === 'year-asc') books.sort((a, b) => (a.year_published || 0) - (b.year_published || 0));
  if (sortValue === 'available-first') books.sort((a, b) => (b.available_copies > 0 ? 1 : 0) - (a.available_copies > 0 ? 1 : 0));

  if (books.length === 0) {
    grid.innerHTML = '<p style="color:#9CA0B3;">No books found.</p>';
    return;
  }

  grid.innerHTML = books.map(book => `
    <div class="book-card">
      <h3>${book.title}</h3>
      <p>${book.genre || 'Uncategorized'} · ${book.year_published || '—'}</p>
      <p>Edition: ${book.edition || '—'}</p>
      <span class="status-pill ${book.available_copies > 0 ? 'status-available' : 'status-unavailable'}">
        ${book.available_copies > 0 ? book.available_copies + ' available' : 'Unavailable'}
      </span>
    </div>
  `).join('');
}

const catalogSearchInput = document.getElementById('catalog-search');
if (catalogSearchInput) {
  catalogSearchInput.addEventListener('input', renderCatalogBooks);
}

const catalogSortSelect = document.getElementById('catalog-sort');
if (catalogSortSelect) {
  catalogSortSelect.addEventListener('change', renderCatalogBooks);
}

loadBooks();

async function loadRecentBooks() {
  try {
    const res = await fetch(API_BASE + '/books');
    const books = await res.json();
    const recent = books.slice(-4).reverse();
    const grid = document.getElementById('recent-books-grid');
    grid.innerHTML = recent.map(book => `
      <div class="book-card">
        <h3>${book.title}</h3>
        <p>${book.genre || 'Uncategorized'} · ${book.year_published || '—'}</p>
        <span class="status-pill ${book.available_copies > 0 ? 'status-available' : 'status-unavailable'}">
          ${book.available_copies > 0 ? book.available_copies + ' available' : 'Unavailable'}
        </span>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load recent books', err);
  }
}
loadRecentBooks();

// --- Fetch and render "my loans" (users only) ---
async function loadMyLoans() {
  if (role !== 'user') return;
  try {
    const res = await fetch(API_BASE + '/transactions/my-loans', {
      headers: { Authorization: 'Bearer ' + token }
    });
    const loans = await res.json();
    const list = document.getElementById('loans-list');
    if (loans.length === 0) {
      list.innerHTML = '<p style="color:#9CA0B3;">You have no active loans.</p>';
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    list.innerHTML = loans.map(loan => {
      const due = new Date(loan.due_date);
      due.setHours(0, 0, 0, 0);
      const overdue = due < today;
      return `
        <div class="loan-row">
          <div>
            <div>${loan.title}</div>
            <div style="font-size:12px; color:#9CA0B3; margin-top:4px;">
              Borrowed: ${loan.issue_date ? new Date(loan.issue_date).toLocaleDateString('en-IN') : '—'}
            </div>
          </div>
          <span style="${overdue ? 'color:#F5A3A3; font-weight:700;' : ''}">
            Due: ${loan.due_date ? new Date(loan.due_date).toLocaleDateString('en-IN') : '—'}
            ${overdue ? ' (Overdue)' : ''}
          </span>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Failed to load loans', err);
  }
}
loadMyLoans();


// --- Manage Users (staff only) ---
let editingUserId = null;

async function loadUsers(search = '') {
  if (role !== 'staff') return;
  try {
    const url = search ? `${API_BASE}/users?search=${encodeURIComponent(search)}` : `${API_BASE}/users`;
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
    let users = await res.json();

    const sortValue = document.getElementById('user-sort') ? document.getElementById('user-sort').value : 'name-asc';
    if (sortValue === 'name-asc') users.sort((a, b) => a.name.localeCompare(b.name));
    if (sortValue === 'name-desc') users.sort((a, b) => b.name.localeCompare(a.name));
    if (sortValue === 'type-student') users.sort((a, b) => (a.user_type === 'Student' ? -1 : 1) - (b.user_type === 'Student' ? -1 : 1));
    if (sortValue === 'type-faculty') users.sort((a, b) => (a.user_type === 'Faculty' ? -1 : 1) - (b.user_type === 'Faculty' ? -1 : 1));

    const list = document.getElementById('users-list');
    list.innerHTML = users.map(u => `
      <div class="user-row">
        <div class="user-row-info">
          <h4>${u.name}</h4>
          <p>${u.email} · ${u.user_type}</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-small" onclick="openUserHistory(${u.user_id}, '${u.name.replace(/'/g, "\\'")}')">History</button>
          <button class="btn-small" onclick="openEditUser(${u.user_id})">Edit</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load users', err);
  }
}

async function openEditUser(userId) {
  try {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      headers: { Authorization: 'Bearer ' + token }
    });
    const user = await res.json();
    editingUserId = user.user_id;
    document.getElementById('edit-name').value = user.name || '';
    document.getElementById('edit-email').value = user.email || '';
    document.getElementById('edit-phone').value = user.phone || '';
    document.getElementById('edit-address').value = user.address || '';
    document.getElementById('edit-type').value = user.user_type || 'Student';
    document.getElementById('edit-password').value = '';
    document.getElementById('edit-user-modal').classList.add('visible');
  } catch (err) {
    console.error('Failed to load user', err);
  }
}

document.getElementById('cancel-edit-user').addEventListener('click', () => {
  document.getElementById('edit-user-modal').classList.remove('visible');
});

document.getElementById('save-edit-user').addEventListener('click', async () => {
  const newPassword = document.getElementById('edit-password').value;

  if (newPassword) {
    const confirmed = confirm('This will change the password for this user. Continue?');
    if (!confirmed) return;
  }

  const body = {
    name: document.getElementById('edit-name').value,
    email: document.getElementById('edit-email').value,
    phone: document.getElementById('edit-phone').value,
    address: document.getElementById('edit-address').value,
    user_type: document.getElementById('edit-type').value,
    password: newPassword
  };
  try {
    const res = await fetch(`${API_BASE}/users/${editingUserId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Failed to update user');
      return;
    }
    document.getElementById('edit-user-modal').classList.remove('visible');
    loadUsers(document.getElementById('user-search').value);
  } catch (err) {
    console.error('Failed to save user', err);
  }
});

const userSearchInput = document.getElementById('user-search');
if (userSearchInput) {
  userSearchInput.addEventListener('input', (e) => {
    loadUsers(e.target.value);
  });
}

const userSortSelect = document.getElementById('user-sort');
if (userSortSelect) {
  userSortSelect.addEventListener('change', () => {
    loadUsers(document.getElementById('user-search').value);
  });
}

if (role === 'staff') {
  loadUsers();
}


// --- Add Book (staff only) ---
async function loadAuthorsAndPublishers() {
  try {
    const [authorsRes, publishersRes] = await Promise.all([
      fetch(API_BASE + '/authors'),
      fetch(API_BASE + '/publishers')
    ]);
    const authors = await authorsRes.json();
    const publishers = await publishersRes.json();

    const authorSelect = document.getElementById('new-book-author');
    authorSelect.innerHTML = '<option value="">Select author...</option>' +
      authors.map(a => `<option value="${a.author_id}">${a.name}</option>`).join('');

    const publisherSelect = document.getElementById('new-book-publisher');
    publisherSelect.innerHTML = '<option value="">Select publisher...</option>' +
      publishers.map(p => `<option value="${p.pub_id}">${p.name}</option>`).join('');
  } catch (err) {
    console.error('Failed to load authors/publishers', err);
  }
}

const openAddBookBtn = document.getElementById('open-add-book');
if (openAddBookBtn) {
  openAddBookBtn.addEventListener('click', () => {
    document.getElementById('new-book-title').value = '';
    document.getElementById('new-book-isbn').value = '';
    document.getElementById('new-book-year').value = '';
    document.getElementById('new-book-genre').selectedIndex = 0;
    document.getElementById('new-book-edition').value = '';
    loadAuthorsAndPublishers();
    document.getElementById('add-book-modal').classList.add('visible');
  });
}

const cancelAddBookBtn = document.getElementById('cancel-add-book');
if (cancelAddBookBtn) {
  cancelAddBookBtn.addEventListener('click', () => {
    document.getElementById('add-book-modal').classList.remove('visible');
  });
}

const addAuthorBtn = document.getElementById('add-author-btn');
if (addAuthorBtn) {
  addAuthorBtn.addEventListener('click', async () => {
    const name = prompt('New author name:');
    if (!name) return;
    try {
      const res = await fetch(API_BASE + '/authors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ name, bio: '' })
      });
      const author = await res.json();
      await loadAuthorsAndPublishers();
      document.getElementById('new-book-author').value = author.author_id;
    } catch (err) {
      alert('Failed to add author');
    }
  });
}

const addPublisherBtn = document.getElementById('add-publisher-btn');
if (addPublisherBtn) {
  addPublisherBtn.addEventListener('click', async () => {
    const name = prompt('New publisher name:');
    if (!name) return;
    try {
      const res = await fetch(API_BASE + '/publishers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ name, address: '' })
      });
      const publisher = await res.json();
      await loadAuthorsAndPublishers();
      document.getElementById('new-book-publisher').value = publisher.pub_id;
    } catch (err) {
      alert('Failed to add publisher');
    }
  });
}

const saveAddBookBtn = document.getElementById('save-add-book');
if (saveAddBookBtn) {
  saveAddBookBtn.addEventListener('click', async () => {
    const body = {
      title: document.getElementById('new-book-title').value,
      isbn: document.getElementById('new-book-isbn').value,
      publisher_id: document.getElementById('new-book-publisher').value || null,
      year_published: document.getElementById('new-book-year').value || null,
      genre: document.getElementById('new-book-genre').value,
      edition: document.getElementById('new-book-edition').value
    };

    try {
      const res = await fetch(API_BASE + '/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to add book');
        return;
      }

      // link the selected author to this new book via book_author
      const authorId = document.getElementById('new-book-author').value;
      if (authorId) {
        await fetch(API_BASE + '/books/' + data.book_id + '/authors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ author_id: authorId })
        });
      }


      // create the requested number of physical copies for this new book
      const numCopies = parseInt(document.getElementById('new-book-copies').value) || 1;
      for (let i = 0; i < numCopies; i++) {
        await fetch(API_BASE + '/copies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ book_id: data.book_id, branch_id: null, condition: 'good' })
        });
      }



      document.getElementById('add-book-modal').classList.remove('visible');
      document.getElementById('new-book-title').value = '';
      document.getElementById('new-book-isbn').value = '';
      document.getElementById('new-book-year').value = '';
      document.getElementById('new-book-genre').value = '';
      document.getElementById('new-book-edition').value = '';
      loadBooks();
      loadRecentBooks();
    } catch (err) {
      console.error('Failed to add book', err);
    }
  });
}


// --- Manage Books: list, search, edit, delete ---
let editingBookId = null;

async function loadManageBooks(search = '') {
  try {
    const res = await fetch(API_BASE + '/books');
    let books = await res.json();
    if (search) {
      const q = search.toLowerCase();
      books = books.filter(b => b.title.toLowerCase().includes(q) || (b.isbn || '').includes(q));
    }
    const list = document.getElementById('manage-books-list');
    list.innerHTML = books.map(b => `
      <div class="user-row">
        <div class="user-row-info">
          <h4>${b.title}</h4>
          <p>${b.isbn || 'No ISBN'} · ${b.genre || 'Uncategorized'} · ${b.status}</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-small" onclick="openEditBook(${b.book_id})">Edit</button>
          <button class="btn-small" onclick="deleteBook(${b.book_id})">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load books for management', err);
  }
}

async function openEditBook(bookId) {
  try {
    const res = await fetch(API_BASE + '/books');
    const books = await res.json();
    const book = books.find(b => b.book_id === bookId);
    if (!book) return;

    editingBookId = book.book_id;

    const publishersRes = await fetch(API_BASE + '/publishers');
    const publishers = await publishersRes.json();
    document.getElementById('edit-book-publisher').innerHTML = publishers
      .map(p => `<option value="${p.pub_id}" ${p.pub_id === book.publisher_id ? 'selected' : ''}>${p.name}</option>`)
      .join('');

    document.getElementById('edit-book-title').value = book.title || '';
    document.getElementById('edit-book-isbn').value = book.isbn || '';
    document.getElementById('edit-book-year').value = book.year_published || '';
    document.getElementById('edit-book-genre').value = book.genre || 'Fiction';
    document.getElementById('edit-book-edition').value = book.edition || '';
    document.getElementById('edit-book-status').value = book.status || 'available';

    document.getElementById('edit-book-modal').classList.add('visible');
  } catch (err) {
    console.error('Failed to load book for editing', err);
  }
}

document.getElementById('cancel-edit-book').addEventListener('click', () => {
  document.getElementById('edit-book-modal').classList.remove('visible');
});

document.getElementById('save-edit-book').addEventListener('click', async () => {
  const body = {
    title: document.getElementById('edit-book-title').value,
    isbn: document.getElementById('edit-book-isbn').value,
    publisher_id: document.getElementById('edit-book-publisher').value || null,
    year_published: document.getElementById('edit-book-year').value || null,
    genre: document.getElementById('edit-book-genre').value,
    edition: document.getElementById('edit-book-edition').value,
    status: document.getElementById('edit-book-status').value
  };
  try {
    const res = await fetch(`${API_BASE}/books/${editingBookId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Failed to update book');
      return;
    }
    document.getElementById('edit-book-modal').classList.remove('visible');
    loadManageBooks(document.getElementById('book-search').value);
    loadBooks();
    loadRecentBooks();
  } catch (err) {
    console.error('Failed to save book', err);
  }
});

async function deleteBook(bookId) {
  if (!confirm('Delete this book? This also removes all its physical copies.')) return;
  try {
    const res = await fetch(`${API_BASE}/books/${bookId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token }
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || 'Failed to delete book');
      return;
    }
    loadManageBooks(document.getElementById('book-search').value);
    loadBooks();
    loadRecentBooks();
  } catch (err) {
    console.error('Failed to delete book', err);
  }
}

const bookSearchInput = document.getElementById('book-search');
if (bookSearchInput) {
  bookSearchInput.addEventListener('input', (e) => {
    loadManageBooks(e.target.value);
  });
}

if (role === 'staff') {
  loadManageBooks();
}


// --- Library notices (JSON-file backed, editable by staff) ---
let editingNoticeId = null;

async function loadNotices() {
  try {
    const res = await fetch(API_BASE + '/notices');
    const notices = await res.json();
    const list = document.getElementById('notice-list');
    list.innerHTML = notices.map(n => `
      <div class="notice-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
          <span class="notice-tag">${n.tag}</span>
          ${role === 'staff' ? `
            <div style="display:flex; gap:6px;">
              <button class="btn-small" onclick="openEditNotice(${n.id})">Edit</button>
              <button class="btn-small" onclick="deleteNotice(${n.id})">Delete</button>
            </div>` : ''}
        </div>
        <p>${n.message}</p>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load notices', err);
  }
}
loadNotices();

if (role === 'staff') {
  const addNoticeBtn = document.getElementById('add-notice-btn');
  if (addNoticeBtn) addNoticeBtn.style.display = 'inline-block';
}

const addNoticeBtn = document.getElementById('add-notice-btn');
if (addNoticeBtn) {
  addNoticeBtn.addEventListener('click', () => {
    editingNoticeId = null;
    document.getElementById('notice-tag').value = '';
    document.getElementById('notice-message').value = '';
    document.getElementById('edit-notice-modal').classList.add('visible');
  });
}

async function openEditNotice(id) {
  try {
    const res = await fetch(API_BASE + '/notices');
    const notices = await res.json();
    const notice = notices.find(n => n.id === id);
    if (!notice) return;
    editingNoticeId = id;
    document.getElementById('notice-tag').value = notice.tag;
    document.getElementById('notice-message').value = notice.message;
    document.getElementById('edit-notice-modal').classList.add('visible');
  } catch (err) {
    console.error('Failed to load notice', err);
  }
}

const cancelEditNoticeBtn = document.getElementById('cancel-edit-notice');
if (cancelEditNoticeBtn) {
  cancelEditNoticeBtn.addEventListener('click', () => {
    document.getElementById('edit-notice-modal').classList.remove('visible');
  });
}

const saveEditNoticeBtn = document.getElementById('save-edit-notice');
if (saveEditNoticeBtn) {
  saveEditNoticeBtn.addEventListener('click', async () => {
    const body = {
      tag: document.getElementById('notice-tag').value,
      message: document.getElementById('notice-message').value
    };
    try {
      const url = editingNoticeId ? `${API_BASE}/notices/${editingNoticeId}` : `${API_BASE}/notices`;
      const method = editingNoticeId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to save notice');
        return;
      }
      document.getElementById('edit-notice-modal').classList.remove('visible');
      loadNotices();
    } catch (err) {
      console.error('Failed to save notice', err);
    }
  });
}

async function deleteNotice(id) {
  if (!confirm('Delete this notice?')) return;
  try {
    await fetch(`${API_BASE}/notices/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token }
    });
    loadNotices();
  } catch (err) {
    console.error('Failed to delete notice', err);
  }
}

// --- Pending fines (staff only): live-calculated from overdue active loans ---
let overdueLoansData = [];

async function loadPendingFines() {
  if (role !== 'staff') return;
  try {
    const res = await fetch(API_BASE + '/transactions/active', {
      headers: { Authorization: 'Bearer ' + token }
    });
    const active = await res.json();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    overdueLoansData = active
      .map(l => {
        const due = new Date(l.due_date);
        due.setHours(0, 0, 0, 0);
        const daysOverdue = Math.max(0, Math.round((today - due) / (1000 * 60 * 60 * 24)));
        return { ...l, daysOverdue, fine: daysOverdue * 5 };
      })
      .filter(l => l.daysOverdue > 0);

    const total = overdueLoansData.reduce((sum, l) => sum + l.fine, 0);
    const summary = document.getElementById('pending-fines-summary');
    summary.textContent = `₹${total.toFixed(2)} total pending`;
  } catch (err) {
    console.error('Failed to load pending fines', err);
    const summary = document.getElementById('pending-fines-summary');
    if (summary) summary.textContent = 'Could not load pending fines.';
  }
}
loadPendingFines();

const pendingFinesCard = document.getElementById('pending-fines-card');
if (pendingFinesCard) {
  pendingFinesCard.addEventListener('click', () => {
    const list = document.getElementById('pending-fines-detail-list');
    if (overdueLoansData.length === 0) {
      list.innerHTML = '<p style="color:#9CA0B3;">No overdue books right now.</p>';
    } else {
      list.innerHTML = overdueLoansData.map(l => `
        <div class="user-row">
          <div class="user-row-info">
            <h4>${l.user_name} — ${l.title}</h4>
            <p>
              Borrowed ${new Date(l.issue_date).toLocaleDateString('en-IN')} ·
              Due ${new Date(l.due_date).toLocaleDateString('en-IN')} ·
              ${l.daysOverdue} day${l.daysOverdue === 1 ? '' : 's'} overdue ·
              Fine ₹${l.fine.toFixed(2)} · Not returned yet
            </p>
          </div>
        </div>
      `).join('');
    }
    document.getElementById('pending-fines-modal').classList.add('visible');
  });
}

const closePendingFinesBtn = document.getElementById('close-pending-fines');
if (closePendingFinesBtn) {
  closePendingFinesBtn.addEventListener('click', () => {
    document.getElementById('pending-fines-modal').classList.remove('visible');
  });
}




// --- Issue a book (staff only) ---
async function loadIssueFormData() {
  try {
    const [usersRes, copiesRes] = await Promise.all([
      fetch(API_BASE + '/users', { headers: { Authorization: 'Bearer ' + token } }),
      fetch(API_BASE + '/copies/available', { headers: { Authorization: 'Bearer ' + token } })
    ]);
    const users = await usersRes.json();
    const copies = await copiesRes.json();

    const userSelect = document.getElementById('issue-user');
    userSelect.innerHTML = '<option value="">Select user...</option>' +
      users.map(u => `<option value="${u.user_id}">${u.name} (${u.user_type})</option>`).join('');

    const copySelect = document.getElementById('issue-copy');
    if (copies.length === 0) {
      copySelect.innerHTML = '<option value="">No copies currently available</option>';
    } else {
      copySelect.innerHTML = '<option value="">Select a copy...</option>' +
        copies.map(c => `<option value="${c.copy_id}">${c.title} (Copy #${c.copy_id})</option>`).join('');
    }
  } catch (err) {
    console.error('Failed to load issue form data', err);
  }
}

// Initialize the due-date calendar picker (dd/mm/yyyy display)
let dueDatePicker;
if (document.getElementById('issue-due-date')) {
  dueDatePicker = flatpickr('#issue-due-date', {
    dateFormat: 'Y-m-d',   // what actually gets submitted to the backend
    altInput: true,
    altFormat: 'd/m/Y',    // what the user sees: dd/mm/yyyy
    minDate: 'today'
  });
}

const openIssueBtn = document.getElementById('open-issue');
if (openIssueBtn) {
  openIssueBtn.addEventListener('click', () => {
    if (dueDatePicker) dueDatePicker.clear();
    loadIssueFormData();
    document.getElementById('issue-book-modal').classList.add('visible');
  });
}

const cancelIssueBtn = document.getElementById('cancel-issue-book');
if (cancelIssueBtn) {
  cancelIssueBtn.addEventListener('click', () => {
    document.getElementById('issue-book-modal').classList.remove('visible');
  });
}

 const saveIssueBtn = document.getElementById('save-issue-book');
if (saveIssueBtn) {
  saveIssueBtn.addEventListener('click', async () => {
    const body = {
      user_id: document.getElementById('issue-user').value,
      copy_id: document.getElementById('issue-copy').value,
      due_date: document.getElementById('issue-due-date').value
    };
    if (!body.user_id || !body.copy_id || !body.due_date) {
      alert('Please fill in all fields.');
      return;
    }
    try {
      const res = await fetch(API_BASE + '/transactions/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to issue book');
        return;
      }
      document.getElementById('issue-book-modal').classList.remove('visible');
      loadPendingFines();
      if (typeof loadTransactions === 'function') loadTransactions();
    } catch (err) {
      console.error('Failed to issue book', err);
    }
  });
}


// --- Currently borrowed (active loans) with Return action ---
let allActiveLoans = [];

async function loadActiveLoans() {
  if (role !== 'staff') return;
  try {
    const res = await fetch(API_BASE + '/transactions/active', {
      headers: { Authorization: 'Bearer ' + token }
    });
    allActiveLoans = await res.json();
    renderActiveLoans(allActiveLoans);
  } catch (err) {
    console.error('Failed to load active loans', err);
  }
}

function renderActiveLoans(loans) {
  const list = document.getElementById('active-loans-list');
  if (!list) return;
  if (loans.length === 0) {
    list.innerHTML = '<p style="color:#9CA0B3;">No books currently checked out.</p>';
    return;
  }
  const today = new Date();
  list.innerHTML = loans.map(l => {
    const due = new Date(l.due_date);
    const overdue = due < today;
    return `
      <div class="user-row">
        <div class="user-row-info">
          <h4>${l.user_name} — ${l.title}</h4>
          <p style="${overdue ? 'color:#F5A3A3;' : ''}">
            Due ${due.toLocaleDateString('en-IN')} ${overdue ? '(Overdue)' : ''}
          </p>
        </div>
        <button class="btn-small" onclick="returnBook(${l.trans_id})">Mark returned</button>
      </div>
    `;
  }).join('');
}

async function returnBook(transId) {
  if (!confirm('Mark this book as returned? Any late fine will be calculated automatically.')) return;
  try {
    const res = await fetch(`${API_BASE}/transactions/return/${transId}`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer ' + token }
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Failed to return book');
      return;
    }
    loadActiveLoans();
    loadPendingFines();
    if (typeof loadTransactions === 'function') loadTransactions();
    loadBooks();
    loadRecentBooks();
  } catch (err) {
    console.error('Failed to return book', err);
  }
}

const activeLoansSearchInput = document.getElementById('active-loans-search');
if (activeLoansSearchInput) {
  activeLoansSearchInput.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const filtered = allActiveLoans.filter(l =>
      l.user_name.toLowerCase().includes(q) || l.title.toLowerCase().includes(q)
    );
    renderActiveLoans(filtered);
  });
}

// --- Full transaction history, search + sort ---
let allTransactions = [];

async function loadTransactions() {
  if (role !== 'staff') return;
  try {
    const res = await fetch(API_BASE + '/transactions', {
      headers: { Authorization: 'Bearer ' + token }
    });
    allTransactions = await res.json();
    renderTransactions();
  } catch (err) {
    console.error('Failed to load transactions', err);
  }
}

function renderTransactions() {
  const list = document.getElementById('txn-list');
  if (!list) return;

  const searchInput = document.getElementById('txn-search');
  const sortSelect = document.getElementById('txn-sort');
  const q = searchInput ? searchInput.value.toLowerCase() : '';
  const sortValue = sortSelect ? sortSelect.value : 'date-desc';

  let txns = allTransactions.filter(t =>
    t.user_name.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)
  );

  if (sortValue === 'date-desc') txns.sort((a, b) => b.trans_id - a.trans_id);
  if (sortValue === 'date-asc') txns.sort((a, b) => a.trans_id - b.trans_id);
  if (sortValue === 'due-asc') txns.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
  if (sortValue === 'fine-desc') txns.sort((a, b) => Number(b.fine_amount) - Number(a.fine_amount));

  if (txns.length === 0) {
    list.innerHTML = '<p style="color:#9CA0B3;">No transactions found.</p>';
    return;
  }

  list.innerHTML = txns.map(t => `
    <div class="user-row">
      <div class="user-row-info">
        <h4>${t.user_name} — ${t.title}</h4>
        <p>
          Issued ${new Date(t.issue_date).toLocaleDateString('en-IN')} ·
          Due ${new Date(t.due_date).toLocaleDateString('en-IN')} ·
          ${t.return_date
            ? 'Returned ' + new Date(t.return_date).toLocaleDateString('en-IN') +
              (Number(t.fine_amount) > 0 ? ' · Fine paid ₹' + Number(t.fine_amount).toFixed(2) : ' · No fine')
            : 'Not returned yet' + (Number(t.fine_amount) > 0 ? ' · Fine accruing' : '')
          }
        </p>
      </div>
    </div>
  `).join('');
}

const txnSearchInput = document.getElementById('txn-search');
if (txnSearchInput) {
  txnSearchInput.addEventListener('input', renderTransactions);
}

const txnSortSelect = document.getElementById('txn-sort');
if (txnSortSelect) {
  txnSortSelect.addEventListener('change', renderTransactions);
}



// --- User borrowing/fine history (staff only) ---
async function openUserHistory(userId, userName) {
  try {
    document.getElementById('user-history-title').textContent = `${userName}'s borrowing history`;
    const res = await fetch(`${API_BASE}/transactions/user/${userId}`, {
      headers: { Authorization: 'Bearer ' + token }
    });
    const history = await res.json();
    const list = document.getElementById('user-history-list');

    if (history.length === 0) {
      list.innerHTML = '<p style="color:#9CA0B3;">No borrowing history yet.</p>';
    } else {
      list.innerHTML = history.map(t => `
        <div class="user-row">
          <div class="user-row-info">
            <h4>${t.title}</h4>
            <p>
              Issued ${new Date(t.issue_date).toLocaleDateString('en-IN')} ·
              Due ${new Date(t.due_date).toLocaleDateString('en-IN')} ·
              ${t.return_date
                ? 'Returned ' + new Date(t.return_date).toLocaleDateString('en-IN') +
                  (Number(t.fine_amount) > 0 ? ' · Fine paid ₹' + Number(t.fine_amount).toFixed(2) : ' · No fine')
                : 'Not returned yet'
              }
            </p>
          </div>
        </div>
      `).join('');
    }
    document.getElementById('user-history-modal').classList.add('visible');
  } catch (err) {
    console.error('Failed to load user history', err);
  }
}

const themeSwitch = document.getElementById('theme-switch');
if (themeSwitch) {
  themeSwitch.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    }
  });
}


const closeUserHistoryBtn = document.getElementById('close-user-history');
if (closeUserHistoryBtn) {
  closeUserHistoryBtn.addEventListener('click', () => {
    document.getElementById('user-history-modal').classList.remove('visible');
  });
}