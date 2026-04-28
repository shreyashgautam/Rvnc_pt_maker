const POSITION_POINTS = {
  1: 15,
  2: 12,
  3: 10,
  4: 8,
  5: 6,
  6: 4,
  7: 2,
  8: 1,
};

function getPositionPoints(position) {
  return POSITION_POINTS[position] || 0;
}

function buildLeaderboard(submissions) {
  const teams = new Map();

  for (const submission of submissions) {
    const teamKey = submission.team_name.trim().toLowerCase();
    const positionPoints = getPositionPoints(submission.position);
    const totalPoints = positionPoints + submission.kills;

    if (!teams.has(teamKey)) {
      teams.set(teamKey, {
        teamName: submission.team_name.trim(),
        kills: 0,
        totalPoints: 0,
        matches: 0,
      });
    }

    const team = teams.get(teamKey);
    team.kills += submission.kills;
    team.totalPoints += totalPoints;
    team.matches += 1;
  }

  return Array.from(teams.values()).sort((left, right) => {
    if (right.totalPoints !== left.totalPoints) {
      return right.totalPoints - left.totalPoints;
    }

    if (right.kills !== left.kills) {
      return right.kills - left.kills;
    }

    return left.teamName.localeCompare(right.teamName);
  });
}

function formatLeaderboard(groupNumber, leaderboard) {
  const header = `🏆 GROUP ${groupNumber} POINTS TABLE`;

  if (leaderboard.length === 0) {
    return `${header}\n\nNo verified submissions found yet.`;
  }

  const lines = leaderboard.map(
    (team, index) =>
      `${index + 1}. ${team.teamName} - ${team.totalPoints} pts (${team.kills} kills)`
  );

  return [header, "", ...lines].join("\n");
}

module.exports = {
  POSITION_POINTS,
  buildLeaderboard,
  formatLeaderboard,
  getPositionPoints,
};
