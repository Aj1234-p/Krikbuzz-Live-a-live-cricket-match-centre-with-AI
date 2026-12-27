// Standard competition ranking: fans with equal points share a rank (1, 2, 2, 4).
// The rows must already be sorted by points, highest first (the server does that).
export function rankRows(rows) {
  let rank = 0;
  let previous = null;
  return rows.map((row, i) => {
    if (row.points !== previous) { rank = i + 1; previous = row.points; }
    return { ...row, rank };
  });
}
