
import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "./models/User.js";
import Post from "./models/Post.js";

const app = express();

// Image upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype.startsWith("image/")
      ? cb(null, true)
      : cb(new Error("Only image files are allowed"))
});

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://mini-social-feed-tan.vercel.app"
];

// Allow additional frontend domains through CLIENT_URL
if (process.env.CLIENT_URL) {
  process.env.CLIENT_URL.split(",").forEach((origin) => {
    const cleanOrigin = origin.trim().replace(/\/$/, "");
    if (cleanOrigin && !allowedOrigins.includes(cleanOrigin)) {
      allowedOrigins.push(cleanOrigin);
    }
  });
}

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.log("Blocked CORS origin:", origin);
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.use(express.json({ limit: "10mb" }));

// JWT TOKEN
const signToken = (id) =>
  jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// AUTH MIDDLEWARE
const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in"
      });
    }

    const payload = jwt.verify(
      header.slice(7),
      process.env.JWT_SECRET
    );

    const user = await User.findById(payload.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    req.user = user;
    next();

  } catch {
    res.status(401).json({
      message: "Invalid or expired session"
    });
  }
};

// POST SERIALIZATION
const serializePost = (post, userId) => {
  const plain = post.toObject();

  return {
    ...plain,
    likedByMe: plain.likes.some(
      (id) => id.toString() === userId
    )
  };
};

// HEALTH CHECK
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// SIGNUP API
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (
      !name?.trim() ||
      !username?.trim() ||
      !email?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const normalizedUsername = username
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    if (!/^[a-z0-9_.]{3,20}$/.test(normalizedUsername)) {
      return res.status(400).json({
        message: "Username must be 3-20 letters, numbers, dots or underscores"
      });
    }

    const exists = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { username: normalizedUsername }
      ]
    });

    if (exists) {
      return res.status(409).json({
        message: "Email or username already exists"
      });
    }

    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12)
    });

    res.status(201).json({
      token: signToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// LOGIN API
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email?.trim().toLowerCase()
    });

    if (
      !user ||
      !(await bcrypt.compare(password || "", user.password))
    ) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    res.json({
      token: signToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// CURRENT USER API
app.get("/api/auth/me", auth, (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    username: req.user.username,
    email: req.user.email
  });
});

// GET POSTS API
app.get("/api/posts", auth, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 10;

    const [posts, total] = await Promise.all([
      Post.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("author", "name username")
        .populate("comments.user", "name username"),

      Post.countDocuments()
    ]);

    res.json({
      posts: posts.map((post) =>
        serializePost(post, req.user._id.toString())
      ),
      page,
      pages: Math.ceil(total / limit),
      total
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// CREATE POST API
app.post(
  "/api/posts",
  auth,
  upload.single("image"),
  async (req, res) => {
    try {
      const content = (req.body.content || "").trim();

      if (!content && !req.file) {
        return res.status(400).json({
          message: "Add text or an image"
        });
      }

      let image;

      if (req.file) {
        image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      }

      const post = await Post.create({
        author: req.user._id,
        content,
        image
      });

      await post.populate("author", "name username");

      res.status(201).json(
        serializePost(post, req.user._id.toString())
      );

    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// LIKE POST API
app.post("/api/posts/:id/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    const userId = req.user._id;

    const alreadyLiked = post.likes.some(
      (id) => id.equals(userId)
    );

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();

    await post.populate("author", "name username");
    await post.populate("comments.user", "name username");

    res.json(
      serializePost(post, userId.toString())
    );

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// COMMENT API
app.post("/api/posts/:id/comments", auth, async (req, res) => {
  try {
    const text = (req.body.text || "").trim();

    if (!text) {
      return res.status(400).json({
        message: "Comment cannot be empty"
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    post.comments.push({
      user: req.user._id,
      text
    });

    await post.save();

    await post.populate("author", "name username");
    await post.populate("comments.user", "name username");

    res.status(201).json(
      serializePost(post, req.user._id.toString())
    );

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GLOBAL ERROR HANDLER
app.use((error, _req, res, _next) => {
  console.error(error);

  res.status(error.status || 500).json({
    message: error.message || "Server error"
  });
});

// SERVER CONFIGURATION
const port = process.env.PORT || 5000;

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  console.error("MONGODB_URI and JWT_SECRET must be configured.");
  process.exit(1);
}

// CONNECT DATABASE AND START SERVER
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
      console.log("Allowed frontend origins:", allowedOrigins);
    });
  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    process.exit(1);
  });
