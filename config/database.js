const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect(
            'mongodb+srv://101324631_db_user:ElRZXTGLyKjO33tl@comp3123assigment1.azshll8.mongodb.net/lab_test1_chat',        
        );
        console.log('MongoDB Atlas connected');
    } catch (err) {
        console.error('DB connection error:', err.message);
        process.exit(1);
    }
};

module.exports = connectDB;
