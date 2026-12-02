require('dotenv').config();

const express = require('express');
//connects to the controller for book copy
const BookCopyController = require('./controllers/bookCopyController');
const sql = require('mssql');
//const joi = require('joi');
const dbConfig = require('./dbConfig');

const app = express();
app.use(express.json());

/*const copySchema = joi.object({
    isbn: joi.string().length(10).required(),
    copyNo: joi.number().integer().min(1).required()
});

//Looks up Book copy
async function checkAvailable(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
    if (result.recordset.length === 0) return null;
    return result.recordset[0].Status === 'D';
  } finally {
    if (connection) await connection.close();
  }
}

//Sets copy status to 'M' for rented
async function markRented(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query("UPDATE BookCopy SET Status = 'M' WHERE ISBN = @isbn AND CopyNo = @copyNo");
  } finally {
    if (connection) await connection.close();
  }
}

//Sets copy status to 'D' for returned
async function markReturned(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query("UPDATE BookCopy SET Status = 'D' WHERE ISBN = @isbn AND CopyNo = @copyNo");
  } finally {
    if (connection) await connection.close();
  }
}*/

app.get('/', (req, res) => {
    res.send('Welcome to the Book Category API');
});
app.get('/about', (req,res) => {
    res.send('Hi My name is Gladriel');
});
app.get('/db-test', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
    .query('SELECT COUNT(*) AS Total FROM Author');
    await pool.close();
    res.status(200).json({ connected: true, authors: result.recordset[0].Total });
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message });
  }
});

app.get('/categories', (req, res) => {
    res.json([
        { id: 1, name: 'Fiction' },
        { id: 2, name: 'Non-Fiction' },
        { id: 3, name: 'Biography' }
    ]);
});

app.get("/authors", async (req, res) => {
    let connection;
    try {
        // connect to SQL server
        connection = await sql.connect(dbConfig);
        // state SQL query
        const sqlQuery = "SELECT AuthorID, Name FROM Author";
        // create request
        const request = connection.request();
        //executes request
        const result = await request.query(sqlQuery);
        // returns results
        res.status(200).json(result.recordset);
    } catch (err) {
        //returns error 
        console.error("ERROR:", err);

    res.status(500).json({
        error: err.message});
    } finally {
        //close connection
        if (connection) await connection.close();
    }
});

app.get('/authors/:id', async (req, res) => {
  // convert
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const sqlQuery = "SELECT AuthorID, Name FROM Author WHERE AuthorID = @id";
    const request = connection.request();
    request.input('id', authorId);
    const result = await request.query(sqlQuery);
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

app.post('/authors', async (req, res) => {
  const { id, name } = req.body;

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const sqlQuery = "INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)";
    const request = connection.request();
    request.input('id', id);
    request.input('name', name);
    const result = await request.query(sqlQuery);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

app.put('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  const { name } = req.body;

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    request.input('name', name);
    const result = await request.query(
      'UPDATE Author SET Name = @name WHERE AuthorID = @id'
    );
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json({ AuthorID: authorId, Name: name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

app.delete('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    const result = await request.query(
      'DELETE FROM Author WHERE AuthorID = @id'
    );
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

app.get("/publishers", async(req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        const result = await request.query('SELECT PublisherID, Name FROM Publisher');
        res.status(200).json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({error: 'Database error'});
    } finally{
        if (connection) await connection.close();
    }
});
app.get('/publishers/:id', async (req, res) => {
    const publisherId = parseInt(req.params.id);
    if (isNaN(publisherId)) {
        return res.status(400).json({ error: 'Invalid id' });
    }
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const sqlQuery = "SELECT PublisherID, Name FROM Publisher WHERE PublisherID = @id";
        const request = connection.request();
        request.input('id', publisherId);
        const result = await request.query(sqlQuery);
        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

app.post('/publishers', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const sqlQuery = `INSERT INTO Publisher (PublisherID, Name)
                          OUTPUT INSERTED.*
                          VALUES (@id, @name)`;
        const request = connection.request();
        request.input('id', req.body.id);
        request.input('name', req.body.name);
        const result = await request.query(sqlQuery);
        res.status(201).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

app.put('/publishers/:id', async (req, res) => {
    const publisherId = parseInt(req.params.id);
    if (isNaN(publisherId)) {
        return res.status(400).json({ error: 'Invalid id' });
    }
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const sqlQuery = 'UPDATE Publisher SET Name = @name WHERE PublisherID = @id';
        const request = connection.request();
        request.input('id', publisherId);
        request.input('name', req.body.name);
        const result = await request.query(sqlQuery);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json({ updated: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

app.delete('/publishers/:id', async (req, res) => {
    const publisherId = parseInt(req.params.id);
    if (isNaN(publisherId)) {
        return res.status(400).json({ error: 'Invalid id' });
    }
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const sqlQuery = 'DELETE FROM Publisher WHERE PublisherID = @id';
        const request = connection.request();
        request.input('id', publisherId);
        const result = await request.query(sqlQuery);
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

//GET all books, with filter option for title
app.get('/books', async (req, res) => {
  const { title } = req.query;
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
    if (title) {
      query += " WHERE Title LIKE '%' + @title + '%'";
      request.input('title', sql.VarChar(200), title);
    }
    const result = await request.query(query);
    res.status(200).json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    if (connection) await connection.close();
  }
});

// GET one book by ISBN
app.get('/books/:isbn', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('isbn', sql.Char(10), req.params.isbn);
    const result = await request.query(
      'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
    );
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
// POST a new book and its author, in one transaction
app.post('/books', async (req, res) => {
  const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
  let connection;
  let transaction;
  try {
    connection = await sql.connect(dbConfig);
    transaction = new sql.Transaction(connection);
    await transaction.begin();

    const bookRequest = transaction.request();
    bookRequest.input('isbn', sql.Char(10), isbn);
    bookRequest.input('title', sql.VarChar(200), title);
    bookRequest.input('yearPublish', sql.Char(4), yearPublish);
    bookRequest.input('publisherId', sql.SmallInt, publisherId);
    bookRequest.input('bookCat', sql.Char(2), bookCat);
    const bookResult = await bookRequest.query(
      'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
      'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
    );

    const authorRequest = transaction.request();
    authorRequest.input('isbn', sql.Char(10), isbn);
    authorRequest.input('authorId', sql.SmallInt, authorId);
    await authorRequest.query(
      'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
    );

    await transaction.commit();
    res.status(201).json(bookResult.recordset[0]);
  } catch (err) {
    console.error(err);
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackErr) {
        console.error(rollbackErr);
      }
    }
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('isbn', sql.Char(10), req.params.isbn);
    request.input('copyNo', sql.TinyInt, req.params.copyNo);
    const result = await request.query(
      'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
      'WHERE ISBN = @isbn AND CopyNo = @copyNo'
    );
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
// PUT: change one copy's rental rate
app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('isbn', sql.Char(10), req.params.isbn);
    request.input('copyNo', sql.TinyInt, req.params.copyNo);
    request.input('rentalRate', sql.SmallMoney, req.body.rentalRate);
    const result = await request.query(
      'UPDATE BookCopy SET RentalRate = @rentalRate OUTPUT INSERTED.* ' +
      'WHERE ISBN = @isbn AND CopyNo = @copyNo'
    );
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});
//DELETES a book copy
app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('isbn', sql.Char(10), req.params.isbn);
    request.input('copyNo', sql.TinyInt, req.params.copyNo);
    const result = await request.query(
      'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
    );
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});

app.put('/books/:isbn/copies/:copyNo/rent', BookCopyController.rentBookCopy);
app.put('/books/:isbn/copies/:copyNo/return', BookCopyController.returnBookCopy);

//RENTS a book copy
/*app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
  //joi validates the request parameters
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });
  // isbn and copyNo are extracted to be used in the functions checkAvailable and markRented
  const isbn = value.isbn;
  const copyNo = value.copyNo;
  try {
    //checks with database if the book copy is available
    const available = await checkAvailable(isbn, copyNo);
    //copy does not exist
    if (available === null) return res.status(404).json({ error: 'Not found' });
    //copy is already rented
    if (available === false) return res.status(409).json({ error: 'Copy is already rented' });
    //marks the copy as rented in the database
    await markRented(isbn, copyNo);
    res.status(200).json({ ISBN: isbn, copyNo: copyNo, Status: 'M' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

//RETURNS a book copy
app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    const available = await checkAvailable(value.isbn, value.copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    if (available === true) return res.status(409).json({ error: 'Copy is not rented' });
    await markReturned(value.isbn, value.copyNo);
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'D' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});*/

app.listen(3000, () => {
    console.log('Listening on port 3000');
});