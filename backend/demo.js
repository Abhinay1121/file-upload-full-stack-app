const fs = require('fs');
const express = require('express');
const multer = require('multer');
const cors = require('cors');

const app = express();

app.use(cors());

// Automatically create 'uploads/' folder if it does not exist
const uploadDir = "uploads/";
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const ds = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const filter = (req, file, cb) => {
    const allowedTypes = ["image/jpg", "image/jpeg", "image/png"];
    if (allowedTypes.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
    } else {
        cb(new Error("INVALID_FILE_TYPE"));
    }
};

const upload = multer({
    storage: ds,
    fileFilter: filter,
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 2
    }
}).array('file');

app.listen(3000, () => {
    console.log('server running at port no 3000');
});

app.post('/upload', (req, res) => {
    upload(req, res, (err) => {
        if (err) {
            console.error("Upload Error:", err);

            // Handle Multer limits (size, file count, etc.)
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).send({
                        code: 'large',
                        message: "File is too large. Only upload files less than 2MB."
                    });
                } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                    return res.status(400).send({
                        code: 'limit_exceeded',
                        message: "Maximum file count exceeded (max 2 files allowed)."
                    });
                } else {
                    return res.status(400).send({
                        code: "multer_error",
                        message: err.message
                    });
                }
            }

            // Handle custom file filter error
            if (err.message === "INVALID_FILE_TYPE") {
                return res.status(400).send({
                    code: "invalid_type",
                    message: "Invalid file type. Only jpeg, jpg, and png are allowed."
                });
            }

            // Handle any other system/filesystem error (e.g. missing folder, permissions)
            return res.status(500).send({
                code: "server_error",
                message: "Server error during upload: " + err.message
            });
        }

        // Success response
        return res.send({
            code: "success",
            message: "uploaded successfully"
        });
    });
});


