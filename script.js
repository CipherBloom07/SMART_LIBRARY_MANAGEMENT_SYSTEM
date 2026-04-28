let books = [];
let loans = [];
let currentUser = null;
let selectedBook = null;

// Show/hide pages
function showPage(pageId) {
  const sections = ["auth", "books", "loan", "loanList", "return", "admin"];
  sections.forEach(id => {
    document.getElementById(id).style.display = (id === pageId) ? "block" : "none";
  });
  if (pageId === "loanList") renderLoanInventory();
}

// Register
function register() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value.trim();
  if (!user || !pass) {
    alert("Please enter username and password.");
    return;
  }
  if (localStorage.getItem("user_" + user)) {
    alert("User already exists!");
    return;
  }
  localStorage.setItem("user_" + user, btoa(pass));
  alert("Registered successfully!");
}

// Login
function login() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value.trim();
  const stored = localStorage.getItem("user_" + user);

  if (stored && stored === btoa(pass)) {
    currentUser = user;
    document.getElementById("navbar").style.display = "flex";
    showPage("books");
    loadBooks();
    loans = JSON.parse(localStorage.getItem("loans_" + currentUser)) || [];

    // Only show Admin button if user is "admin"
    const adminBtn = document.getElementById("adminBtn");
    adminBtn.style.display = (currentUser === "admin") ? "inline-block" : "none";
  } else {
    alert("Invalid credentials or user not registered.");
  }
}

// Load books
async function loadBooks() {
  const storedBooks = localStorage.getItem("books_data");
  if (storedBooks) {
    books = JSON.parse(storedBooks);
  } else {
    try {
      const response = await fetch("books.json");
      books = await response.json();
    } catch {
      books = [];
    }
  }
  renderBooks();
}

// Render books
function renderBooks() {
  const list = document.getElementById("bookList");
  list.innerHTML = "";
  books.forEach(book => {
    const div = document.createElement("div");
    div.className = "book-card";
    div.innerHTML = `
      <span>${book.title}</span>
      <div>
        <button class="borrow-btn" onclick="startBorrow(${book.id})">Borrow</button>
        <button class="return-btn" onclick="startReturn(${book.id})">Return</button>
      </div>
    `;
    list.appendChild(div);
  });
}

// Borrow workflow
function startBorrow(bookId) {
  selectedBook = books.find(b => b.id === bookId);
  showPage("loan");
}

function confirmBorrow() {
  const student = document.getElementById("studentName").value.trim();
  const id = document.getElementById("studentId").value.trim();
  if (!student || !id) {
    alert("Please enter student name and ID.");
    return;
  }

  const borrowDate = new Date();
  const dueDate = new Date(borrowDate.getTime());
  dueDate.setDate(borrowDate.getDate() + 14);

  // Store ISO strings so they survive JSON.stringify
  loans.push({
    book: selectedBook,
    student,
    id,
    borrowDate: borrowDate.toISOString(),
    dueDate: dueDate.toISOString()
  });

  localStorage.setItem("loans_" + currentUser, JSON.stringify(loans));

  alert(`✅ ${student} borrowed "${selectedBook.title}" on ${borrowDate.toDateString()}.\n📅 Due date: ${dueDate.toDateString()}`);
  showPage("books");
}

// Return workflow
function startReturn(bookId) {
  selectedBook = books.find(b => b.id === bookId);
  showPage("return");
}

function confirmReturn() {
  const student = document.getElementById("returnName").value.trim();
  const id = document.getElementById("returnId").value.trim();
  if (!student || !id) {
    alert("Please enter student name and ID.");
    return;
  }
  const loanIndex = loans.findIndex(
    l => l.book.id === selectedBook.id && l.student === student && l.id === id
  );
  if (loanIndex === -1) {
    alert("No record found for this student/book.");
    return;
  }
  const loan = loans[loanIndex];
  const today = new Date();
  const daysLate = Math.floor((today - new Date(loan.borrowDate)) / (1000 * 60 * 60 * 24));
  if (daysLate > 14) {
    const fine = (daysLate - 14) * 0.75;
    alert(`⚠️ Late return! Fine: $${fine.toFixed(2)}`);
  } else {
    alert(`✅ Book returned on time`);
  }
  loans.splice(loanIndex, 1);
  localStorage.setItem("loans_" + currentUser, JSON.stringify(loans));
  showPage("books");
}

// Admin add book
function addBook() {
  const title = document.getElementById("newBook").value.trim();
  if (!title) {
    alert("Please enter a book title.");
    return;
  }
  const newId = books.length ? Math.max(...books.map(b => b.id)) + 1 : 1;
  const newBook = { id: newId, title };
  books.push(newBook);
  localStorage.setItem("books_data", JSON.stringify(books));
  renderBooks();
  renderAdminInventory();
  document.getElementById("newBook").value = "";
  alert(`📚 Added new book: "${title}"`);
}

function renderAdminInventory() {
  const div = document.getElementById("adminInventory");
  div.innerHTML = "<h3>Current Inventory</h3>";
  books.forEach(book => {
    const p = document.createElement("p");
    p.textContent = `${book.id}. ${book.title}`;
    div.appendChild(p);
  });
}

// User add book
function addUserBook() {
  const title = document.getElementById("userBook").value.trim();
  if (!title) {
    alert("Please enter a book title.");
    return;
  }
  const newId = books.length ? Math.max(...books.map(b => b.id)) + 1 : 1;
  const newBook = { id: newId, title };
  books.push(newBook);
  localStorage.setItem("books_data", JSON.stringify(books));
  renderBooks();
  document.getElementById("userBook").value = "";
  alert(`📚 Added new book: "${title}"`);
}

// Loan inventory display
function renderLoanInventory() {
  const div = document.getElementById("loanInventory");
  div.innerHTML = "";
  if (loans.length === 0) {
    div.innerHTML = "<p>No current loans.</p>";
    return;
  }
  loans.forEach(l => {
    const borrowDate = new Date(l.borrowDate);
    const dueDate = new Date(l.dueDate);
    const p = document.createElement("p");
    p.textContent = `${l.student} (ID: ${l.id}) borrowed "${l.book.title}" on ${borrowDate.toDateString()} — Due: ${dueDate.toDateString()}`;
    div.appendChild(p);
  });
}
