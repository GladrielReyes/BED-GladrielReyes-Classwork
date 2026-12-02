require('dotenv').config();

const express = require('express');
const sql = require('mssql');
const joi = require('joi');

const app = express();
app.use(express.json());

const dbConfig = {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {trustServerCertificate: true },
}
console.log("SQL Server:", process.env.DB_SERVER);
console.log("Database:", process.env.DB_NAME);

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
res.json({ connected: true, authors: result.recordset[0].Total });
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
//creates API endpoint, req represents incoming request, 
// res represents response sent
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
        res.json(result.recordset);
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
// GET /authors/:id: one author.
app.get('/authors/:id', async (req, res) => {
  // req.params.id is always a string, so convert it first.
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

// POST /authors: add an author.
// No NP Bookstore primary key is IDENTITY, so the client sends the id.
// A duplicate id breaks the primary key and ends up in catch as a 500.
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
    // OUTPUT INSERTED.* returns the row exactly as stored.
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

// PUT /authors/:id: change an author's name.
// The URL (req.params) picks the row. The body (req.body) carries the new value.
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
    // An UPDATE that matches no row is not an error to SQL Server,
    // so the route has to check.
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

// DELETE /authors/:id: remove an author.
// An author who is referenced in BookAuthor is refused by the foreign key,
// which ends up in catch as a 500.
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
    // 204 means success with no body, so this is the one response without .json().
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

// Start Session 6 from here:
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
app.listen(3000, () => {
    console.log('Listening on port 3000');
});
