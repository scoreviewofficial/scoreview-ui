const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// In-memory data store for Express REST API
let teams = [
  {
    id: 'team_1',
    name: 'Mumbai Masters',
    shortName: 'MM',
    city: 'Mumbai',
    category: 'Club',
    stats: { matches: 24, wins: 16, losses: 7, ties: 1, winPercentage: 66.7 }
  },
  {
    id: 'team_2',
    name: 'Bangalore Blasters',
    shortName: 'BB',
    city: 'Bangalore',
    category: 'Club',
    stats: { matches: 22, wins: 13, losses: 9, ties: 0, winPercentage: 59.1 }
  }
];

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Authentication
app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body;
  res.json({
    token: 'jwt_mock_token_scoreview',
    user: {
      id: 'usr_1',
      fullName: 'Jegan Keerthana',
      email: identifier.includes('@') ? identifier : 'scorer@scoreview.io',
      mobile: '+91 98765 43210',
      role: 'admin'
    }
  });
});

app.post('/api/auth/register', (req, res) => {
  res.json({
    token: 'jwt_mock_token_registered',
    user: {
      id: 'usr_' + Date.now(),
      fullName: req.body.fullName,
      email: req.body.email,
      mobile: req.body.mobile,
      role: 'admin'
    }
  });
});

// Teams REST endpoints
app.get('/api/teams', (req, res) => {
  res.json(teams);
});

app.post('/api/teams', (req, res) => {
  const newTeam = {
    id: 'team_' + Date.now(),
    ...req.body,
    createdAt: new Date().toISOString()
  };
  teams.push(newTeam);
  res.status(201).json(newTeam);
});

app.get('/api/teams/:id', (req, res) => {
  const team = teams.find((t) => t.id === req.params.id);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  res.json(team);
});

// Start server if executed directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ScoreView REST API server running on http://localhost:${PORT}`);
  });
}

module.exports = app;

