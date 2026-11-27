CREATE TABLE author (
    author_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    bio TEXT
);

CREATE TABLE publisher (
    pub_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    address TEXT
);

CREATE TABLE book (
    book_id SERIAL PRIMARY KEY,
    isbn VARCHAR(20) UNIQUE,
    title VARCHAR(255) NOT NULL,
    year_published INT,
    genre VARCHAR(100),
    edition VARCHAR(50),
    status VARCHAR(20) DEFAULT 'available',
    publisher_id INT REFERENCES publisher(pub_id)
);

CREATE TABLE book_author (
    book_id INT REFERENCES book(book_id) ON DELETE CASCADE,
    author_id INT REFERENCES author(author_id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, author_id)
);

CREATE TABLE branch (
    branch_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255),
    contact VARCHAR(50)
);

CREATE TABLE book_copy (
    copy_id SERIAL PRIMARY KEY,
    book_id INT NOT NULL REFERENCES book(book_id) ON DELETE CASCADE,
    branch_id INT REFERENCES branch(branch_id),
    condition VARCHAR(50) DEFAULT 'good',
    status VARCHAR(20) DEFAULT 'available'
);

CREATE TABLE staff (
    staff_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    role VARCHAR(50),
    email VARCHAR(150) UNIQUE,
    branch_id INT REFERENCES branch(branch_id)
);

CREATE TABLE app_user (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    join_date DATE DEFAULT CURRENT_DATE,
    user_type VARCHAR(20) CHECK (user_type IN ('Student', 'Faculty'))
);

CREATE TABLE transaction (
    trans_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES app_user(user_id),
    copy_id INT NOT NULL REFERENCES book_copy(copy_id),
    staff_id INT REFERENCES staff(staff_id),
    issue_date DATE DEFAULT CURRENT_DATE,
    due_date DATE,
    return_date DATE,
    fine_amount NUMERIC(8,2) DEFAULT 0
);