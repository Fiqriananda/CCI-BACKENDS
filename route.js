import express from 'express';
import auth from "./middleware/auth.js";
import specialLog from "./middleware/specialLog.js";
import { db } from "./mysql.js";
import NodeCache from 'node-cache';
const cache = new NodeCache();
const router = express.Router();
// const books = [
//   { title: "Inception", penulis: "Christopher Nolan" },
//   { title: "The Matrix", penulis: "Lana Wachowski, Lilly Wachowski" },
//   { title: "Interstellar", penulis: "Christopher Nolan" },
// ];

router.get('/books', async (req, res) => {
    try {
        const cachedBooks = cache.get('books');
        if(cachedBooks) {
            console.log("Returning cached books");
            return res.json(cachedBooks);
        }

        const [books] = await db.execute("SELECT * FROM book");
        if(books.length === 0){ 
            return res.status(404).json({ message: "No books found" }); 
        }
        cache.set('books', books)
        res.json(books);
    } catch (error) {
        console.error("Error fetching books:", error);
        throw new Error(error.message || "Failed to fetch books");
    }
});

router.get('/books/:id', (req,res) => {
    const book = books[req.params.id];
    if (book) {
        res.status(200).json(book);
    } else {
        res.status(404).json({ message: "Book not found" });
    }
});
router.use(auth);

router.post('/books', specialLog, (req,res) => {
    const { title, penulis } = req.body;
    if (title && penulis) {
        const newBook = { title, penulis };
        const query = "INSERT INTO book (judul, penulis) VALUES (?, ?)";
        db.execute(query, [title, penulis])
            .then(() => {
                res.status(201).json(newBook);
            })
            .catch((error) => {
                console.error("Error adding book:", error);
                res.status(500).json({ message: "Failed to add book" });
            });
    } else {
        res.status(400).json({ message: "Title and penulis are required" });
    }
});

router.delete('/books/:id', (req,res) => {
    const id = req.params.id;
    if (id >= 0 && id < books.length) {
        const deletedBook = books.splice(id, 1);
        res.status(200).json(deletedBook[0]);
    } else {
        res.status(404).json({ message: "Book not found" });
    }
});

export default router;