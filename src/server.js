const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4000;

// Disable ETag / 304 caching so frontend always gets fresh JSON
app.set("etag", false);

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// In-memory demo content data
const content = [
  {
    id: "1",
    title: "Action Blockbuster",
    description: "High-octane action from start to finish.",
    thumbnailUrl: "/thumbnails/action-blockbuster.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    category: "Movies",
    year: 2023,
    rating: "13+",
    durationMinutes: 112,
    genres: ["Action", "Adventure"],
  },
  {
    id: "2",
    title: "City Nights",
    description: "A slow-burn drama set in a neon city.",
    thumbnailUrl: "/thumbnails/city-nights.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    category: "Movies",
    year: 2022,
    rating: "16+",
    durationMinutes: 98,
    genres: ["Drama"],
  },
  {
    id: "3",
    title: "Space Quest",
    description: "A group of explorers venture into deep space.",
    thumbnailUrl: "/thumbnails/space-quest.jpg",
    videoUrl:
      "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    category: "Series",
    year: 2024,
    rating: "13+",
    durationMinutes: 48,
    genres: ["Sci-Fi", "Adventure"],
  },
  {
    id: "4",
    title: "Laugh Out Loud",
    description: "Stand-up comedy special to make your day.",
    thumbnailUrl: "/thumbnails/laugh-out-loud.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    category: "Movies",
    year: 2021,
    rating: "13+",
    durationMinutes: 72,
    genres: ["Comedy"],
  },
  {
    id: "5",
    title: "Mystery Manor",
    description: "A detective unravels secrets in an old mansion.",
    thumbnailUrl: "/thumbnails/mystery-manor.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    category: "Series",
    year: 2020,
    rating: "16+",
    durationMinutes: 55,
    genres: ["Thriller", "Mystery"],
  },
  {
    id: "6",
    title: "Kids Adventure",
    description: "Fun-filled animated adventure for kids.",
    thumbnailUrl: "/thumbnails/kids-adventure.jpg",
    videoUrl:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    category: "Movies",
    year: 2019,
    rating: "7+",
    durationMinutes: 65,
    genres: ["Kids", "Family"],
  },
];

// In-memory users, sessions, and per-profile state
const users = [];
let nextUserId = 2;

const sessions = new Map(); // token -> userId

const watchlistByProfile = {}; // profileId -> [contentId]
const progressByProfile = {}; // profileId -> { [contentId]: { position, duration, lastUpdated } }

// Seed a demo user so the frontend can work immediately
const demoUser = {
  id: "u1",
  email: "demo@example.com",
  password: "password",
  profiles: [
    { id: "u1-p1", name: "Vignesh", avatarUrl: null },
    { id: "u1-p2", name: "Guest", avatarUrl: null },
  ],
};
users.push(demoUser);

function createToken(userId) {
  return `demo-token-${userId}`;
}

const demoToken = createToken(demoUser.id);
sessions.set(demoToken, demoUser.id);

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token || !sessions.has(token)) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const userId = sessions.get(token);
  const user = users.find((u) => u.id === userId);

  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  req.user = user;
  next();
}

function getProfileFromUser(user, profileId) {
  return user.profiles.find((p) => p.id === profileId);
}

// Basic health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "ott-backend" });
});

// List all content
app.get("/api/content", (req, res) => {
  res.json(content);
});

// Get content by ID
app.get("/api/content/:id", (req, res) => {
  const item = content.find((c) => c.id === req.params.id);
  if (!item) {
    return res.status(404).json({ message: "Content not found" });
  }
  const similar = content
    .filter((c) => c.id !== item.id && c.category === item.category)
    .slice(0, 10);

  res.json({
    ...item,
    similar,
  });
});

// Auth endpoints (replace with real auth/JWT + DB later)
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Email and password are required" });
  }

  const user = users.find(
    (u) => u.email === email && u.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = createToken(user.id);
  sessions.set(token, user.id);

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      profiles: user.profiles,
    },
  });
});

app.post("/api/auth/register", (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Email and password are required" });
  }

  const existing = users.find((u) => u.email === email);
  if (existing) {
    return res
      .status(409)
      .json({ message: "User with this email already exists" });
  }

  const userId = `u${nextUserId++}`;
  const defaultProfiles = [
    {
      id: `${userId}-p1`,
      name: name || "Profile 1",
      avatarUrl: null,
    },
  ];

  const user = {
    id: userId,
    email,
    password,
    profiles: defaultProfiles,
  };

  users.push(user);

  const token = createToken(user.id);
  sessions.set(token, user.id);

  res.status(201).json({
    token,
    user: {
      id: user.id,
      email: user.email,
      profiles: user.profiles,
    },
  });
});

// Get current authenticated user (for restoring sessions)
app.get("/api/auth/me", authMiddleware, (req, res) => {
  const { id, email, profiles } = req.user;
  res.json({ id, email, profiles });
});

// Profiles CRUD (profile selection screen)
app.get("/api/profiles", authMiddleware, (req, res) => {
  res.json(req.user.profiles);
});

app.post("/api/profiles", authMiddleware, (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ message: "Profile name is required" });
  }

  const profileId = `${req.user.id}-p${req.user.profiles.length + 1}`;
  const profile = { id: profileId, name, avatarUrl: null };
  req.user.profiles.push(profile);

  res.status(201).json(profile);
});

app.patch("/api/profiles/:profileId", authMiddleware, (req, res) => {
  const { profileId } = req.params;
  const { name } = req.body;

  const profile = getProfileFromUser(req.user, profileId);
  if (!profile) {
    return res.status(404).json({ message: "Profile not found" });
  }

  if (name) {
    profile.name = name;
  }

  res.json(profile);
});

app.delete("/api/profiles/:profileId", authMiddleware, (req, res) => {
  const { profileId } = req.params;

  const index = req.user.profiles.findIndex((p) => p.id === profileId);
  if (index === -1) {
    return res.status(404).json({ message: "Profile not found" });
  }

  req.user.profiles.splice(index, 1);
  delete watchlistByProfile[profileId];
  delete progressByProfile[profileId];

  res.status(204).send();
});

// Home screen: featured + rows (including Continue Watching)
app.get("/api/home", authMiddleware, (req, res) => {
  const { profileId } = req.query;

  let profile =
    (profileId && getProfileFromUser(req.user, profileId)) ||
    req.user.profiles[0];

  if (!profile) {
    return res
      .status(404)
      .json({ message: "Profile not found for home screen" });
  }

  const profileProgress = progressByProfile[profile.id] || {};

  const continueWatchingItems = Object.keys(profileProgress)
    .map((contentId) => {
      const base = content.find((c) => c.id === contentId);
      if (!base) return null;
      return {
        ...base,
        progress: profileProgress[contentId],
      };
    })
    .filter(Boolean);

  const rows = [];

  if (continueWatchingItems.length > 0) {
    rows.push({
      id: "continue-watching",
      title: `Continue Watching for ${profile.name}`,
      items: continueWatchingItems,
    });
  }

  rows.push(
    {
      id: "popular",
      title: "Popular on OTT",
      items: content.slice(0, 10),
    },
    {
      id: "movies",
      title: "Movies",
      items: content.filter((c) => c.category === "Movies"),
    },
    {
      id: "series",
      title: "Series",
      items: content.filter((c) => c.category === "Series"),
    }
  );

  const featured = content[0] || null;

  res.json({
    profile: { id: profile.id, name: profile.name },
    featured,
    rows,
  });
});

// Search screen
app.get("/api/search", authMiddleware, (req, res) => {
  const { query, category } = req.query;

  let results = content;

  if (query) {
    const q = query.toLowerCase();
    results = results.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }

  if (category) {
    results = results.filter(
      (c) => c.category.toLowerCase() === category.toLowerCase()
    );
  }

  res.json(results);
});

// My List (per profile)
app.get(
  "/api/profiles/:profileId/list",
  authMiddleware,
  (req, res) => {
    const { profileId } = req.params;
    const profile = getProfileFromUser(req.user, profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const ids = watchlistByProfile[profileId] || [];
    const items = ids
      .map((id) => content.find((c) => c.id === id))
      .filter(Boolean);

    res.json(items);
  }
);

app.post(
  "/api/profiles/:profileId/list",
  authMiddleware,
  (req, res) => {
    const { profileId } = req.params;
    const { contentId } = req.body;

    const profile = getProfileFromUser(req.user, profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const item = content.find((c) => c.id === contentId);
    if (!item) {
      return res.status(404).json({ message: "Content not found" });
    }

    const list = watchlistByProfile[profileId] || [];
    if (!list.includes(contentId)) {
      list.push(contentId);
    }
    watchlistByProfile[profileId] = list;

    res.status(201).json({ profileId, contentId });
  }
);

app.delete(
  "/api/profiles/:profileId/list/:contentId",
  authMiddleware,
  (req, res) => {
    const { profileId, contentId } = req.params;

    const profile = getProfileFromUser(req.user, profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const list = watchlistByProfile[profileId] || [];
    const nextList = list.filter((id) => id !== contentId);
    watchlistByProfile[profileId] = nextList;

    res.status(204).send();
  }
);

// Playback progress / Continue Watching
app.post(
  "/api/profiles/:profileId/progress",
  authMiddleware,
  (req, res) => {
    const { profileId } = req.params;
    const { contentId, position, duration } = req.body;

    const profile = getProfileFromUser(req.user, profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const item = content.find((c) => c.id === contentId);
    if (!item) {
      return res.status(404).json({ message: "Content not found" });
    }

    if (typeof position !== "number") {
      return res
        .status(400)
        .json({ message: "Numeric position is required" });
    }

    const progress =
      progressByProfile[profileId] || {};

    progress[contentId] = {
      position,
      duration: typeof duration === "number" ? duration : null,
      lastUpdated: new Date().toISOString(),
    };

    progressByProfile[profileId] = progress;

    res.status(201).json({
      profileId,
      contentId,
      progress: progress[contentId],
    });
  }
);

app.get(
  "/api/profiles/:profileId/continue-watching",
  authMiddleware,
  (req, res) => {
    const { profileId } = req.params;

    const profile = getProfileFromUser(req.user, profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    const profileProgress =
      progressByProfile[profileId] || {};

    const items = Object.keys(profileProgress)
      .map((contentId) => {
        const base = content.find((c) => c.id === contentId);
        if (!base) return null;
        return {
          ...base,
          progress: profileProgress[contentId],
        };
      })
      .filter(Boolean);

    res.json(items);
  }
);

app.listen(PORT, () => {
  console.log(`OTT backend listening on http://localhost:${PORT}`);
});

