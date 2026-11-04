-- ==============================================================================
-- Cricket Score Management Application Database Schema
-- Compatible with PostgreSQL and MySQL
-- ==============================================================================

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    mobile VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    city VARCHAR(100),
    role VARCHAR(30) DEFAULT 'scorer' CHECK (role IN ('admin', 'scorer', 'player', 'viewer')),
    avatar_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Teams
CREATE TABLE IF NOT EXISTS teams (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    short_name VARCHAR(10) NOT NULL,
    logo_url TEXT,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    category VARCHAR(50) DEFAULT 'Club',
    description TEXT,
    captain_id VARCHAR(50),
    vice_captain_id VARCHAR(50),
    coach_name VARCHAR(100),
    contact_number VARCHAR(30),
    team_color VARCHAR(20) DEFAULT '#16A34A',
    home_ground VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Players
CREATE TABLE IF NOT EXISTS players (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    photo_url TEXT,
    date_of_birth DATE,
    gender VARCHAR(20) DEFAULT 'Male',
    mobile VARCHAR(30),
    email VARCHAR(150),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    role VARCHAR(50) NOT NULL CHECK (role IN ('Batter', 'Bowler', 'All-rounder', 'Wicketkeeper')),
    batting_style VARCHAR(50) DEFAULT 'Right-handed',
    bowling_style VARCHAR(50) DEFAULT 'Right-arm medium',
    jersey_number INT,
    experience_level VARCHAR(50) DEFAULT 'Club',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. TeamPlayers (Many-to-Many mapping of players to teams)
CREATE TABLE IF NOT EXISTS team_players (
    id VARCHAR(50) PRIMARY KEY,
    team_id VARCHAR(50) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    player_id VARCHAR(50) NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    jersey_number INT,
    role_in_team VARCHAR(50) DEFAULT 'Player',
    is_captain BOOLEAN DEFAULT FALSE,
    is_vice_captain BOOLEAN DEFAULT FALSE,
    is_wicket_keeper BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (team_id, player_id)
);

-- 5. Tournaments
CREATE TABLE IF NOT EXISTS tournaments (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    logo_url TEXT,
    banner_url TEXT,
    description TEXT,
    organizer_name VARCHAR(150) NOT NULL,
    organizer_contact VARCHAR(50),
    category VARCHAR(100),
    format VARCHAR(50) DEFAULT 'League + Knockout',
    status VARCHAR(50) DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Registration Open', 'Ongoing', 'Completed', 'Cancelled')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    registration_deadline DATE,
    venue VARCHAR(200),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    ball_type VARCHAR(50) DEFAULT 'Leather',
    pitch_type VARCHAR(50) DEFAULT 'Turf',
    entry_fee DECIMAL(10, 2) DEFAULT 0.00,
    overs_per_innings INT DEFAULT 20,
    max_overs_per_bowler INT DEFAULT 4,
    players_per_team INT DEFAULT 11,
    min_players INT DEFAULT 8,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. TournamentTeams
CREATE TABLE IF NOT EXISTS tournament_teams (
    id VARCHAR(50) PRIMARY KEY,
    tournament_id VARCHAR(50) NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    team_id VARCHAR(50) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    seed_number INT,
    group_name VARCHAR(50),
    UNIQUE (tournament_id, team_id)
);

-- 7. TournamentGroups
CREATE TABLE IF NOT EXISTS tournament_groups (
    id VARCHAR(50) PRIMARY KEY,
    tournament_id VARCHAR(50) NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    group_name VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Matches
CREATE TABLE IF NOT EXISTS matches (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    tournament_id VARCHAR(50) REFERENCES tournaments(id) ON DELETE SET NULL,
    team_a_id VARCHAR(50) NOT NULL REFERENCES teams(id),
    team_b_id VARCHAR(50) NOT NULL REFERENCES teams(id),
    status VARCHAR(50) DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Live', 'Innings Break', 'Completed', 'Abandoned')),
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    venue VARCHAR(200) NOT NULL,
    ground_name VARCHAR(150),
    format VARCHAR(50) DEFAULT 'T20',
    total_overs INT DEFAULT 20,
    max_overs_per_bowler INT DEFAULT 4,
    ball_type VARCHAR(50) DEFAULT 'Leather',
    pitch_type VARCHAR(50) DEFAULT 'Turf',
    toss_winner_id VARCHAR(50) REFERENCES teams(id),
    toss_decision VARCHAR(20) CHECK (toss_decision IN ('bat', 'bowl')),
    current_innings_number INT DEFAULT 1,
    winner_team_id VARCHAR(50) REFERENCES teams(id),
    win_margin VARCHAR(100),
    match_summary TEXT,
    man_of_the_match_id VARCHAR(50) REFERENCES players(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. MatchPlayers (Playing XI & substitutes)
CREATE TABLE IF NOT EXISTS match_players (
    id VARCHAR(50) PRIMARY KEY,
    match_id VARCHAR(50) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    team_id VARCHAR(50) NOT NULL REFERENCES teams(id),
    player_id VARCHAR(50) NOT NULL REFERENCES players(id),
    is_playing_xi BOOLEAN DEFAULT TRUE,
    is_captain BOOLEAN DEFAULT FALSE,
    is_wicket_keeper BOOLEAN DEFAULT FALSE,
    batting_order INT,
    bowling_order INT,
    UNIQUE (match_id, player_id)
);

-- 10. Innings
CREATE TABLE IF NOT EXISTS innings (
    id VARCHAR(50) PRIMARY KEY,
    match_id VARCHAR(50) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INT NOT NULL CHECK (innings_number IN (1, 2)),
    batting_team_id VARCHAR(50) NOT NULL REFERENCES teams(id),
    bowling_team_id VARCHAR(50) NOT NULL REFERENCES teams(id),
    total_runs INT DEFAULT 0,
    wickets INT DEFAULT 0,
    overs_decimal DECIMAL(4, 1) DEFAULT 0.0,
    legal_balls INT DEFAULT 0,
    wides INT DEFAULT 0,
    no_balls INT DEFAULT 0,
    byes INT DEFAULT 0,
    leg_byes INT DEFAULT 0,
    penalty_runs INT DEFAULT 0,
    target_runs INT,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (match_id, innings_number)
);

-- 11. BattingScores
CREATE TABLE IF NOT EXISTS batting_scores (
    id VARCHAR(50) PRIMARY KEY,
    innings_id VARCHAR(50) NOT NULL REFERENCES innings(id) ON DELETE CASCADE,
    player_id VARCHAR(50) NOT NULL REFERENCES players(id),
    batting_position INT,
    runs INT DEFAULT 0,
    balls_faced INT DEFAULT 0,
    fours INT DEFAULT 0,
    sixes INT DEFAULT 0,
    strike_rate DECIMAL(6, 2) DEFAULT 0.00,
    is_out BOOLEAN DEFAULT FALSE,
    dismissal_type VARCHAR(50),
    bowler_id VARCHAR(50) REFERENCES players(id),
    fielder_id VARCHAR(50) REFERENCES players(id),
    dismissal_text VARCHAR(200)
);

-- 12. BowlingFigures
CREATE TABLE IF NOT EXISTS bowling_figures (
    id VARCHAR(50) PRIMARY KEY,
    innings_id VARCHAR(50) NOT NULL REFERENCES innings(id) ON DELETE CASCADE,
    player_id VARCHAR(50) NOT NULL REFERENCES players(id),
    overs_bowled DECIMAL(4, 1) DEFAULT 0.0,
    legal_balls INT DEFAULT 0,
    maidens INT DEFAULT 0,
    runs_conceded INT DEFAULT 0,
    wickets INT DEFAULT 0,
    economy DECIMAL(6, 2) DEFAULT 0.00,
    wides INT DEFAULT 0,
    no_balls INT DEFAULT 0,
    dot_balls INT DEFAULT 0
);

-- 13. BallEvents
CREATE TABLE IF NOT EXISTS ball_events (
    id VARCHAR(50) PRIMARY KEY,
    innings_id VARCHAR(50) NOT NULL REFERENCES innings(id) ON DELETE CASCADE,
    over_number INT NOT NULL,
    ball_in_over INT NOT NULL,
    striker_id VARCHAR(50) NOT NULL REFERENCES players(id),
    non_striker_id VARCHAR(50) NOT NULL REFERENCES players(id),
    bowler_id VARCHAR(50) NOT NULL REFERENCES players(id),
    runs_bat INT DEFAULT 0,
    runs_extra INT DEFAULT 0,
    extra_type VARCHAR(30) DEFAULT 'none',
    is_legal_ball BOOLEAN DEFAULT TRUE,
    is_boundary_four BOOLEAN DEFAULT FALSE,
    is_boundary_six BOOLEAN DEFAULT FALSE,
    is_wicket BOOLEAN DEFAULT FALSE,
    wicket_type VARCHAR(50),
    player_out_id VARCHAR(50) REFERENCES players(id),
    display_ball VARCHAR(10) NOT NULL,
    commentary_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Commentary
CREATE TABLE IF NOT EXISTS commentary (
    id VARCHAR(50) PRIMARY KEY,
    match_id VARCHAR(50) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INT NOT NULL,
    over_number INT NOT NULL,
    ball_number INT NOT NULL,
    commentary_text TEXT NOT NULL,
    highlight_tag VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. MatchOfficials
CREATE TABLE IF NOT EXISTS match_officials (
    id VARCHAR(50) PRIMARY KEY,
    match_id VARCHAR(50) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    umpire1 VARCHAR(100),
    umpire2 VARCHAR(100),
    tv_umpire VARCHAR(100),
    match_referee VARCHAR(100),
    scorer VARCHAR(100)
);

-- 16. PointsTable
CREATE TABLE IF NOT EXISTS points_table (
    id VARCHAR(50) PRIMARY KEY,
    tournament_id VARCHAR(50) NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    team_id VARCHAR(50) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    matches_played INT DEFAULT 0,
    wins INT DEFAULT 0,
    losses INT DEFAULT 0,
    ties INT DEFAULT 0,
    no_results INT DEFAULT 0,
    points INT DEFAULT 0,
    net_run_rate DECIMAL(6, 3) DEFAULT 0.000,
    runs_for INT DEFAULT 0,
    overs_for DECIMAL(5, 1) DEFAULT 0.0,
    runs_against INT DEFAULT 0,
    overs_against DECIMAL(5, 1) DEFAULT 0.0,
    UNIQUE (tournament_id, team_id)
);

-- 17. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    link_url TEXT,
    entity_id VARCHAR(50),
    entity_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 18. AuditLogs
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    performed_by VARCHAR(50) REFERENCES users(id),
    previous_state JSON,
    new_state JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

