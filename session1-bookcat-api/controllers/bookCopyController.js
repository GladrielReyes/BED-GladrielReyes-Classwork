//Control for book validation
const joi = require('joi');

const copySchema = joi.object({
    isbn: joi.string().length(10).required(),
    copyNo: joi.number().integer().min(1).required()
});

//Controls for renting and returning book copies

//RENTS a book copy
async function rentBookCopy(req, res) {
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
};

//RETURNS a book copy
async function returnBookCopy(req, res) {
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
};

module.exports = {
  rentBookCopy,
  returnBookCopy
};
