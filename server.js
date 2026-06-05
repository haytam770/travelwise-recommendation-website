const express = require("express");
const session = require("express-session");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcrypt");

const app = express();
const PORT = process.env.PORT || 3000;
const SALT_ROUNDS = 10;
const dataDir = path.join(__dirname, "data");
const usersFile = path.join(dataDir, "users.json");
const backupFile = path.join(dataDir, "users-backup.json");

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || "travelwise-local-session-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));
app.use((req, res, next) => {
  const blockedPaths = ["/data", "/backups", "/node_modules", "/server.js", "/package.json", "/package-lock.json"];
  if (blockedPaths.some(blockedPath => req.path === blockedPath || req.path.startsWith(`${blockedPath}/`))) {
    return res.status(404).send("Not found");
  }
  return next();
});
app.use(express.static(__dirname));

function ensureDataFiles() {
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, "[]", "utf8");
    if (!fs.existsSync(backupFile)) fs.writeFileSync(backupFile, "[]", "utf8");
  } catch (error) {
    console.error("Database setup failed:", error.message);
  }
}

function parseUsers(raw) {
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

function readUsers() {
  ensureDataFiles();
  try {
    const users = parseUsers(fs.readFileSync(usersFile, "utf8"));
    return migratePlainTextPasswords(users);
  } catch (error) {
    console.error("Could not read users.json:", error.message);
    try {
      const backupUsers = parseUsers(fs.readFileSync(backupFile, "utf8"));
      const migratedBackupUsers = migratePlainTextPasswords(backupUsers);
      fs.writeFileSync(usersFile, JSON.stringify(migratedBackupUsers, null, 2), "utf8");
      fs.writeFileSync(backupFile, JSON.stringify(migratedBackupUsers, null, 2), "utf8");
      return migratedBackupUsers;
    } catch (backupError) {
      console.error("Could not restore users backup:", backupError.message);
      try {
        fs.writeFileSync(usersFile, "[]", "utf8");
        fs.writeFileSync(backupFile, "[]", "utf8");
      } catch (resetError) {
        console.error("Could not reset database files:", resetError.message);
      }
      return [];
    }
  }
}

function writeUsers(users) {
  ensureDataFiles();
  try {
    const data = JSON.stringify(users, null, 2);
    fs.writeFileSync(usersFile, data, "utf8");
    fs.writeFileSync(backupFile, data, "utf8");
    return true;
  } catch (error) {
    console.error("Could not write users database:", error.message);
    return false;
  }
}

function isBcryptHash(password) {
  return typeof password === "string" && /^\$2[aby]\$\d{2}\$/.test(password);
}

function migratePlainTextPasswords(users) {
  try {
    let changed = false;
    const migratedUsers = users.map(user => {
      if (!user || typeof user.password !== "string" || isBcryptHash(user.password)) return user;
      changed = true;
      return {
        ...user,
        password: bcrypt.hashSync(user.password, SALT_ROUNDS),
        savedPlaces: Array.isArray(user.savedPlaces) ? user.savedPlaces : []
      };
    });
    if (changed) writeUsers(migratedUsers);
    return migratedUsers;
  } catch (error) {
    console.error("Could not migrate plaintext passwords:", error.message);
    return users;
  }
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    savedPlaces: Array.isArray(user.savedPlaces) ? user.savedPlaces : []
  };
}

function getCurrentUser() {
  const users = readUsers();
  return users.find(user => user.id === app.request.session?.userId);
}

function isValidEmail(email) {
  const match = String(email).match(/^([a-z][a-z0-9]*)@gmail\.com$/i);
  if (!match) return false;
  const localPart = match[1].toLowerCase();
  const letterCount = (localPart.match(/[a-z]/g) || []).length;
  const blockedNames = ["user", "test", "example", "travel", "traveler"];
  return letterCount >= 3 && !blockedNames.some(name => localPart.startsWith(name));
}

function isValidPassword(password) {
  return String(password).length >= 8 &&
    String(password).includes("@") &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password);
}

function requireUser(req, res, next) {
  try {
    const users = readUsers();
    const user = users.find(item => item.id === req.session.userId);
    if (!user) return res.status(401).json({ error: "Please sign in first." });
    req.currentUser = user;
    req.users = users;
    next();
  } catch (error) {
    return res.status(500).json({ error: "Account service is temporarily unavailable." });
  }
}

app.post("/api/signup", async (req, res) => {
  try {
    const fullName = String(req.body.fullName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (fullName.length < 2) return res.status(400).json({ error: "Please enter your full name." });
    if (!isValidEmail(email)) return res.status(400).json({ error: "Use a Gmail address like haytam123@gmail.com. Use letters and optional numbers only." });
    if (!isValidPassword(password)) return res.status(400).json({ error: "Password must be 8+ characters and include @, a letter, and a number." });
    if (password !== confirmPassword) return res.status(400).json({ error: "Confirm password must match the password." });

    const users = readUsers();
    if (users.some(user => user.email === email)) {
      return res.status(409).json({ error: "An account with this email already exists. Please sign in instead." });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = {
      id: crypto.randomUUID(),
      fullName,
      email,
      password: passwordHash,
      savedPlaces: []
    };
    users.push(user);
    if (!writeUsers(users)) return res.status(500).json({ error: "Could not save account. Please try again." });
    return res.status(201).json({ message: "Account created successfully. You can now sign in and start saving destinations.", user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ error: "Could not create account. Please try again." });
  }
});

app.post("/api/signin", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const users = readUsers();
    const user = users.find(item => item.email === email);
    if (!user) return res.status(401).json({ error: "Email or password is incorrect." });
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) return res.status(401).json({ error: "Email or password is incorrect." });
    req.session.userId = user.id;
    return res.json({ message: `Welcome back, ${user.fullName}.`, user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ error: "Could not sign in. Please try again." });
  }
});

app.post("/api/logout", (req, res) => {
  try {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      return res.json({ message: "You have signed out." });
    });
  } catch (error) {
    return res.status(500).json({ error: "Could not sign out. Please try again." });
  }
});

app.get("/api/session", (req, res) => {
  try {
    const users = readUsers();
    const user = users.find(item => item.id === req.session.userId);
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return res.status(500).json({ error: "Could not read session." });
  }
});

app.get("/api/saved-places", requireUser, (req, res) => {
  return res.json({ savedPlaces: Array.isArray(req.currentUser.savedPlaces) ? req.currentUser.savedPlaces : [] });
});

app.post("/api/saved-places", requireUser, (req, res) => {
  try {
    const placeId = String(req.body.id || "").trim();
    if (!placeId) return res.status(400).json({ error: "Destination id is required." });
    const user = req.users.find(item => item.id === req.currentUser.id);
    if (!Array.isArray(user.savedPlaces)) user.savedPlaces = [];
    if (!user.savedPlaces.includes(placeId)) user.savedPlaces.push(placeId);
    if (!writeUsers(req.users)) return res.status(500).json({ error: "Could not save destination." });
    return res.json({ savedPlaces: user.savedPlaces });
  } catch (error) {
    return res.status(500).json({ error: "Could not save destination." });
  }
});

app.delete("/api/saved-places/:id", requireUser, (req, res) => {
  try {
    const user = req.users.find(item => item.id === req.currentUser.id);
    user.savedPlaces = (user.savedPlaces || []).filter(id => id !== req.params.id);
    if (!writeUsers(req.users)) return res.status(500).json({ error: "Could not remove destination." });
    return res.json({ savedPlaces: user.savedPlaces });
  } catch (error) {
    return res.status(500).json({ error: "Could not remove destination." });
  }
});

ensureDataFiles();
app.listen(PORT, () => {
  console.log(`TravelWise server running at http://localhost:${PORT}`);
});
