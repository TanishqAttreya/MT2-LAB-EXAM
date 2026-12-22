import express from "express";

const app = express();
const PORT = 4500;

const rooms = [
  { id: 1, name: "Cozy Standard", type: "Standard", view: "City View", pricePerNight: 2500, roomsLeft: 6 },
  { id: 2, name: "Royal Deluxe", type: "Deluxe", view: "Sea View", pricePerNight: 4500, roomsLeft: 0 },
  { id: 3, name: "Garden Standard", type: "Standard", view: "Garden View", pricePerNight: 2800, roomsLeft: 4 },
];

const FIELDS = ["name", "type", "view", "pricePerNight", "roomsLeft"];

// Returns an error message for invalid values, otherwise null
const validate = (data) => {
  for (const key of ["name", "type", "view"]) {
    if (key in data && (typeof data[key] !== "string" || !data[key].trim())) {
      return `${key} must be a non-empty string`;
    }
  }
  if ("pricePerNight" in data && !(Number.isFinite(data.pricePerNight) && data.pricePerNight > 0)) {
    return "pricePerNight must be a positive number";
  }
  if ("roomsLeft" in data && !(Number.isInteger(data.roomsLeft) && data.roomsLeft >= 0)) {
    return "roomsLeft must be a whole number, 0 or more";
  }
  return null;
};

const findIndexById = (id) => rooms.findIndex((room) => room.id === Number(id));
const notFound = (res) => res.status(404).json({ message: "Room not found" });

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.json());

// Q1. HTML responses
app.get("/", (req, res) => {
  res.status(200).send("<h1>Welcome to Sunrise Hotel</h1><p>Room Booking Application</p>");
});

app.get("/facilities", (req, res) => {
  res.status(200).send(`
    <h1>Sunrise Hotel</h1>
    <p><strong>Check-in:</strong> 12:00 PM</p>
    <p><strong>Check-out:</strong> 11:00 AM</p>
    <ul><li>Free Wi-Fi</li><li>Swimming Pool</li><li>Restaurant</li><li>Parking</li></ul>
  `);
});

// Q2. JSON responses
app.get("/rooms", (req, res) => {
  res.status(200).json(rooms);
});

// Must stay before /rooms/:id
app.get("/rooms/available", (req, res) => {
  res.status(200).json(rooms.filter((room) => room.roomsLeft > 0));
});

app.get("/rooms/:id", (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res);
  res.status(200).json(rooms[index]);
});

// Q3. Add, update and delete
app.post("/rooms", (req, res) => {
  const body = req.body ?? {};
  const missing = ["id", ...FIELDS].filter((key) => body[key] === undefined || body[key] === "");
  if (missing.length) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }
  if (!Number.isInteger(body.id) || body.id <= 0) {
    return res.status(400).json({ message: "id must be a positive whole number" });
  }
  const error = validate(body);
  if (error) return res.status(400).json({ message: error });
  if (findIndexById(body.id) !== -1) {
    return res.status(409).json({ message: "Room id already exists" });
  }

  const { id, name, type, view, pricePerNight, roomsLeft } = body;
  const room = { id, name, type, view, pricePerNight, roomsLeft };
  rooms.push(room);
  res.status(201).json({ message: "Room added successfully", room });
});

app.put("/rooms/:id", (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res);

  const body = req.body ?? {};
  // Only known fields are copied, so the id can never change
  const updates = Object.fromEntries(FIELDS.filter((key) => key in body).map((key) => [key, body[key]]));
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No valid fields to update" });
  }
  const error = validate(updates);
  if (error) return res.status(400).json({ message: error });

  Object.assign(rooms[index], updates);
  res.status(200).json({ message: "Room updated successfully", room: rooms[index] });
});

app.delete("/rooms/:id", (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res);

  const [room] = rooms.splice(index, 1);
  res.status(200).json({ message: "Room deleted successfully", room });
});

// Q4. Unknown routes and errors
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Express Server running at http://localhost:${PORT}`);
});
